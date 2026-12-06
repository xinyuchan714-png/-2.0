-- 舊振南：資料表、權限（RLS）、安全函式。原則：前端不能直接寫入任何訂單資料，一律走下方函式，由資料庫驗證。
create table public.products(id int generated always as identity primary key, name text not null unique, price int not null check(price>0), color text not null default '', active boolean not null default true);
insert into public.products(name,price,color) values('綠豆椪',45,'p-mung'),('鳳梨酥',40,'p-pine'),('蛋黃酥',50,'p-egg'),('抹茶咖啡',55,'p-matcha'),('養生龍眼',55,'p-longan');
create table public.profiles(user_id uuid primary key references auth.users on delete cascade, name text not null default '', phone text not null default '');
-- 員工身分只存在這張表；只有資訊人員能在 Supabase 後台新增（沒有任何前端寫入權限）
create table public.staff(user_id uuid primary key references auth.users on delete cascade, role text not null check(role in('logistics','staff','manager')), name text not null default '', created_at timestamptz not null default now());
create table public.orders(id bigint generated always as identity primary key, order_no text not null unique, user_id uuid not null references auth.users,
 customer_name text not null, phone text not null, email text not null default '', recipient_name text not null, recipient_phone text not null, address text not null,
 box_size int not null check(box_size in(4,6,9)), items text[] not null, total int not null check(total>0),
 status text not null default '待付款' check(status in('待付款','已付款','製作中','已出貨','已完成','已取消')), confirmed_at timestamptz, created_at timestamptz not null default now());
create index on public.orders(user_id);
create table public.shipments(id bigint generated always as identity primary key, order_id bigint not null unique references public.orders on delete cascade, carrier text not null default '', tracking_no text not null default '',
 status text not null default '待出貨' check(status in('待出貨','已取貨','運送中','配送中','已送達','異常')), updated_at timestamptz not null default now());
create table public.shipment_events(id bigint generated always as identity primary key, shipment_id bigint not null references public.shipments on delete cascade, status text not null, note text not null default '', by_user uuid, created_at timestamptz not null default now());
create table public.gifts(id bigint generated always as identity primary key, code text not null unique, order_id bigint not null references public.orders on delete cascade, sender_name text not null, message text not null default '', glyph text not null default '囍', created_at timestamptz not null default now());
create table public.replies(id bigint generated always as identity primary key, gift_code text not null references public.gifts(code) on delete cascade, name text not null, message text not null default '', return_gift boolean not null default false, created_at timestamptz not null default now());
create table public.events(id bigint generated always as identity primary key, type text not null check(type in('pageview','click','qr_scan')), path text not null default '', target text not null default '', gift_code text, session text not null default '', created_at timestamptz not null default now());
create table public.audit_log(id bigint generated always as identity primary key, user_id uuid, action text, table_name text, row_id text, old_data jsonb, new_data jsonb, created_at timestamptz not null default now());
create table public.rate_limits(k text not null, ts timestamptz not null default now());
create index on public.rate_limits(k,ts);

-- 工具函式
create function public.my_role() returns text language sql stable security definer set search_path=public,pg_temp as $$ select role from public.staff where user_id=auth.uid() $$;
create function public.require_role(variadic r text[]) returns void language plpgsql security definer set search_path=public,pg_temp as $$
begin if public.my_role() is null or not (public.my_role()=any(r)) then raise exception 'forbidden'; end if; end $$;
create function public.client_ip() returns text language sql stable as $$ select coalesce(nullif(current_setting('request.headers',true)::json->>'cf-connecting-ip',''),nullif(split_part(coalesce(current_setting('request.headers',true)::json->>'x-forwarded-for',''),',',1),''),'unknown') $$;
create function public.rate_ok(p_k text,p_max int,p_sec int) returns boolean language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if random()<0.02 then delete from rate_limits where ts<now()-interval '1 hour'; end if;
 if (select count(*) from rate_limits where k=p_k and ts>now()-make_interval(secs=>p_sec))>=p_max then return false; end if;
 insert into rate_limits(k) values(p_k); return true; end $$;

-- 新會員自動建立 profile（長度限制）
create function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin insert into profiles(user_id,name,phone) values(new.id,left(coalesce(new.raw_user_meta_data->>'name',''),30),left(coalesce(new.raw_user_meta_data->>'phone',''),20)); return new; end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- 稽核紀錄：訂單、物流、商品、員工的任何修改與刪除都會留下前後內容
create function public.audit() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin insert into audit_log(user_id,action,table_name,row_id,old_data,new_data) values(auth.uid(),tg_op,tg_table_name,coalesce(to_jsonb(new)->>'id',to_jsonb(old)->>'id',to_jsonb(old)->>'user_id'),to_jsonb(old),to_jsonb(new)); return coalesce(new,old); end $$;
create trigger a_orders after update or delete on public.orders for each row execute function public.audit();
create trigger a_ship after update or delete on public.shipments for each row execute function public.audit();
create trigger a_prod after update or delete on public.products for each row execute function public.audit();
create trigger a_staff after update or delete on public.staff for each row execute function public.audit();

-- 消費者：下單（金額由資料庫依商品表計算，不信任前端）
create function public.create_order(p_items text[],p_customer_name text,p_phone text,p_email text,p_recipient_name text,p_recipient_phone text,p_address text,p_sender_name text,p_message text,p_glyph text)
returns json language plpgsql security definer set search_path=public,pg_temp as $$
declare uid uuid:=auth.uid(); n int; c int; tot int; oid bigint; no text; code text; cn text; ph text;
begin
 if uid is null then raise exception 'login_required'; end if;
 if not rate_ok('order:'||uid,10,3600) then raise exception 'rate_limited'; end if;
 n:=coalesce(array_length(p_items,1),0);
 if n not in(4,6,9) then raise exception 'bad_box_size'; end if;
 select count(*),sum(pr.price) into c,tot from unnest(p_items) i join products pr on pr.name=i and pr.active;
 if c<>n then raise exception 'bad_item'; end if;
 cn:=left(btrim(coalesce(p_customer_name,'')),30); ph:=btrim(coalesce(p_phone,''));
 if cn='' or ph !~ '^[0-9+ -]{8,20}$' then raise exception 'bad_contact'; end if;
 if char_length(btrim(coalesce(p_address,''))) not between 5 and 120 then raise exception 'bad_address'; end if;
 no:='HY'||to_char(now() at time zone 'Asia/Taipei','YYYYMMDD')||upper(substr(replace(gen_random_uuid()::text,'-',''),1,6));
 insert into orders(order_no,user_id,customer_name,phone,email,recipient_name,recipient_phone,address,box_size,items,total)
 values(no,uid,cn,ph,coalesce(auth.jwt()->>'email',''),left(coalesce(nullif(btrim(p_recipient_name),''),cn),30),left(coalesce(nullif(btrim(p_recipient_phone),''),ph),20),btrim(p_address),n,p_items,tot) returning id into oid;
 insert into shipments(order_id) values(oid);
 if btrim(coalesce(p_message,''))<>'' then
  code:=substr(replace(gen_random_uuid()::text,'-',''),1,12);
  insert into gifts(code,order_id,sender_name,message,glyph) values(code,oid,left(coalesce(nullif(btrim(p_sender_name),''),cn),12),left(btrim(p_message),80),left(coalesce(nullif(btrim(p_glyph),''),'囍'),2));
 end if;
 return json_build_object('order_no',no,'total',tot,'gift_code',code);
end $$;

-- 公開：祝福頁（只回傳必要欄位；掃描次數順便記錄）
create function public.get_gift(p_code text) returns json language plpgsql security definer set search_path=public,pg_temp as $$
declare g gifts;
begin
 if coalesce(p_code,'') !~ '^[a-f0-9]{12}$' then return null; end if;
 select * into g from gifts where code=p_code; if not found then return null; end if;
 if rate_ok('scan:'||client_ip(),60,600) then insert into events(type,path,gift_code) values('qr_scan','/gift',p_code); end if;
 return json_build_object('sender',g.sender_name,'message',g.message,'glyph',g.glyph);
end $$;
create function public.reply_gift(p_code text,p_name text,p_message text,p_return boolean) returns void language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if not rate_ok('reply:'||client_ip(),10,3600) then raise exception 'rate_limited'; end if;
 if coalesce(p_code,'') !~ '^[a-f0-9]{12}$' or not exists(select 1 from gifts where code=p_code) then raise exception 'not_found'; end if;
 if btrim(coalesce(p_name,''))='' then raise exception 'name_required'; end if;
 insert into replies(gift_code,name,message,return_gift) values(p_code,left(btrim(p_name),20),left(btrim(coalesce(p_message,'')),100),coalesce(p_return,false));
end $$;
create function public.track_event(p_type text,p_path text,p_target text,p_session text) returns void language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if p_type not in('pageview','click') then return; end if;
 if not rate_ok('ev:'||left(coalesce(p_session,''),40)||client_ip(),200,600) then return; end if;
 insert into events(type,path,target,session) values(p_type,left(coalesce(p_path,''),120),left(coalesce(p_target,''),40),left(coalesce(p_session,''),40));
end $$;

-- 內部員工：物流人員只能透過這些函式看到「收件所需資訊」，看不到訂購人 Email／金額
create function public.staff_shipments() returns table(id bigint,order_no text,order_status text,recipient_name text,recipient_phone text,address text,items text[],carrier text,tracking_no text,status text,updated_at timestamptz)
language plpgsql security definer set search_path=public,pg_temp as $$
begin perform require_role('logistics','staff','manager');
 return query select s.id,o.order_no,o.status,o.recipient_name,o.recipient_phone,o.address,o.items,s.carrier,s.tracking_no,s.status,s.updated_at
 from shipments s join orders o on o.id=s.order_id where o.status not in('待付款','已取消') order by s.updated_at desc limit 200; end $$;
create function public.staff_update_shipment(p_id bigint,p_status text,p_carrier text,p_tracking text,p_note text) returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare s shipments; os text;
begin perform require_role('logistics','staff','manager');
 select * into s from shipments where id=p_id for update; if not found then raise exception 'not_found'; end if;
 select status into os from orders where id=s.order_id; if os in('待付款','已取消') then raise exception 'forbidden'; end if;
 if p_status not in('待出貨','已取貨','運送中','配送中','已送達','異常') then raise exception 'bad_status'; end if;
 update shipments set status=p_status,carrier=left(btrim(coalesce(p_carrier,'')),30),tracking_no=left(btrim(coalesce(p_tracking,'')),40),updated_at=now() where id=p_id;
 if p_status<>s.status then
  insert into shipment_events(shipment_id,status,note,by_user) values(p_id,p_status,left(coalesce(p_note,''),80),auth.uid());
  update orders set status=case p_status when '已取貨' then '已出貨' when '運送中' then '已出貨' when '已送達' then '已完成' else status end where id=s.order_id;
 end if;
end $$;
create function public.staff_set_order_status(p_id bigint,p_status text) returns void language plpgsql security definer set search_path=public,pg_temp as $$
begin perform require_role('staff','manager');
 if p_status not in('待付款','已付款','製作中','已出貨','已完成','已取消') then raise exception 'bad_status'; end if;
 update orders set status=p_status where id=p_id; end $$;

-- 權限：先全部收回，再逐項開放
alter table public.products enable row level security;
alter table public.profiles enable row level security;
alter table public.staff enable row level security;
alter table public.orders enable row level security;
alter table public.shipments enable row level security;
alter table public.shipment_events enable row level security;
alter table public.gifts enable row level security;
alter table public.replies enable row level security;
alter table public.events enable row level security;
alter table public.audit_log enable row level security;
alter table public.rate_limits enable row level security;create policy products_read on public.products for select using(active);
create policy products_mgr on public.products for all to authenticated using(my_role()='manager') with check(my_role()='manager');
create policy prof_sel on public.profiles for select to authenticated using(user_id=auth.uid());
create policy prof_upd on public.profiles for update to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy staff_self on public.staff for select to authenticated using(user_id=auth.uid());
create policy ord_own on public.orders for select to authenticated using(user_id=auth.uid());
create policy ord_staff on public.orders for select to authenticated using(my_role() in('staff','manager'));
create policy ship_own on public.shipments for select to authenticated using(exists(select 1 from public.orders o where o.id=order_id and o.user_id=auth.uid()));
create policy ship_staff on public.shipments for select to authenticated using(my_role() in('staff','manager'));
create policy ev_own on public.shipment_events for select to authenticated using(exists(select 1 from public.shipments s join public.orders o on o.id=s.order_id where s.id=shipment_id and o.user_id=auth.uid()));
create policy ev_staff on public.shipment_events for select to authenticated using(my_role() in('staff','manager'));
create policy gift_own on public.gifts for select to authenticated using(exists(select 1 from public.orders o where o.id=order_id and o.user_id=auth.uid()));
create policy gift_staff on public.gifts for select to authenticated using(my_role() in('staff','manager'));
create policy rep_staff on public.replies for select to authenticated using(my_role() in('staff','manager'));
create policy evt_mgr on public.events for select to authenticated using(my_role()='manager');
create policy audit_mgr on public.audit_log for select to authenticated using(my_role()='manager');

revoke all on all tables in schema public from anon,authenticated;
revoke execute on all functions in schema public from public,anon,authenticated;
alter default privileges in schema public revoke execute on functions from public;
grant select on public.products to anon,authenticated;
grant insert,update,delete on public.products to authenticated;
grant select on public.profiles,public.staff,public.orders,public.shipments,public.shipment_events,public.gifts,public.replies,public.events,public.audit_log to authenticated;
grant update(name,phone) on public.profiles to authenticated;
grant execute on function public.my_role() to authenticated;
grant execute on function public.get_gift(text),public.reply_gift(text,text,text,boolean),public.track_event(text,text,text,text) to anon,authenticated;
grant execute on function public.create_order(text[],text,text,text,text,text,text,text,text,text),public.staff_shipments(),public.staff_update_shipment(bigint,text,text,text,text),public.staff_set_order_status(bigint,text) to authenticated;

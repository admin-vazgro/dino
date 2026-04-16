create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new."updatedAt" = now();
  return new;
end;
$$;

create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  "passwordHash" text,
  "fullName" text not null,
  role text not null default 'CUSTOMER' check (role in ('CUSTOMER', 'HOTEL_REP', 'ADMIN')),
  avatar text,
  "isActive" boolean not null default true,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now(),
  "passwordResetToken" uuid unique,
  "passwordResetExpiry" timestamptz
);

create table if not exists public.restaurants (
  id uuid primary key default gen_random_uuid(),
  "ownerId" uuid not null unique references public.users(id) on delete cascade,
  name text not null,
  description text not null,
  address text not null,
  city text not null,
  postcode text not null,
  latitude double precision not null,
  longitude double precision not null,
  phone text not null,
  email text not null,
  website text,
  "priceRange" text not null default 'MEDIUM' check ("priceRange" in ('LOW', 'MEDIUM', 'HIGH')),
  "cuisineTags" text not null default '[]',
  "occasionTags" text not null default '[]',
  "coverImage" text,
  "isVerified" boolean not null default false,
  "isActive" boolean not null default true,
  "averageRating" double precision not null default 0,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);

create table if not exists public.restaurant_images (
  id uuid primary key default gen_random_uuid(),
  "restaurantId" uuid not null references public.restaurants(id) on delete cascade,
  "imageUrl" text not null,
  "displayOrder" integer not null default 0,
  "createdAt" timestamptz not null default now()
);

create table if not exists public.table_maps (
  id uuid primary key default gen_random_uuid(),
  "restaurantId" uuid not null references public.restaurants(id) on delete cascade,
  "mapImageUrl" text not null,
  "uploadedAt" timestamptz not null default now()
);

create table if not exists public.restaurant_tables (
  id uuid primary key default gen_random_uuid(),
  "restaurantId" uuid not null references public.restaurants(id) on delete cascade,
  "tableNumber" text not null,
  capacity integer not null,
  "positionX" double precision not null default 0,
  "positionY" double precision not null default 0,
  "isAvailable" boolean not null default true,
  "createdAt" timestamptz not null default now()
);

create table if not exists public.menu_categories (
  id uuid primary key default gen_random_uuid(),
  "restaurantId" uuid not null references public.restaurants(id) on delete cascade,
  name text not null,
  "displayOrder" integer not null default 0,
  "createdAt" timestamptz not null default now()
);

create table if not exists public.menu_items (
  id uuid primary key default gen_random_uuid(),
  "categoryId" uuid not null references public.menu_categories(id) on delete cascade,
  "restaurantId" uuid not null references public.restaurants(id) on delete cascade,
  name text not null,
  description text,
  price double precision not null,
  "imageUrl" text,
  allergens text not null default '[]',
  "isAvailable" boolean not null default true,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  "customerId" uuid not null references public.users(id) on delete cascade,
  "restaurantId" uuid not null references public.restaurants(id) on delete cascade,
  "tableId" uuid not null references public.restaurant_tables(id) on delete cascade,
  "bookingDate" text not null,
  "bookingTime" text not null,
  "guestCount" integer not null,
  "specialRequests" text,
  "allergensDeclared" text not null default '[]',
  status text not null default 'PENDING' check (status in ('PENDING', 'CONFIRMED', 'REJECTED', 'CANCELLED', 'COMPLETED')),
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  "customerId" uuid not null references public.users(id) on delete cascade,
  "restaurantId" uuid not null references public.restaurants(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  comment text,
  "createdAt" timestamptz not null default now(),
  unique ("customerId", "restaurantId")
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  "userId" uuid not null references public.users(id) on delete cascade,
  title text not null,
  body text not null,
  "isRead" boolean not null default false,
  "createdAt" timestamptz not null default now()
);

create table if not exists public.favourite_restaurants (
  id uuid primary key default gen_random_uuid(),
  "userId" uuid not null references public.users(id) on delete cascade,
  "restaurantId" uuid not null references public.restaurants(id) on delete cascade,
  "createdAt" timestamptz not null default now(),
  unique ("userId", "restaurantId")
);

create index if not exists users_email_idx on public.users(email);
create index if not exists restaurants_owner_idx on public.restaurants("ownerId");
create index if not exists restaurants_city_idx on public.restaurants(city);
create index if not exists restaurant_images_restaurant_idx on public.restaurant_images("restaurantId");
create index if not exists table_maps_restaurant_idx on public.table_maps("restaurantId");
create index if not exists restaurant_tables_restaurant_idx on public.restaurant_tables("restaurantId");
create index if not exists menu_categories_restaurant_idx on public.menu_categories("restaurantId");
create index if not exists menu_items_restaurant_idx on public.menu_items("restaurantId");
create index if not exists menu_items_category_idx on public.menu_items("categoryId");
create index if not exists bookings_customer_idx on public.bookings("customerId");
create index if not exists bookings_restaurant_idx on public.bookings("restaurantId");
create index if not exists bookings_table_idx on public.bookings("tableId");
create index if not exists reviews_restaurant_idx on public.reviews("restaurantId");
create index if not exists reviews_customer_idx on public.reviews("customerId");
create index if not exists notifications_user_idx on public.notifications("userId");
create index if not exists favourite_restaurants_user_idx on public.favourite_restaurants("userId");
create index if not exists favourite_restaurants_restaurant_idx on public.favourite_restaurants("restaurantId");

drop trigger if exists users_set_updated_at on public.users;
create trigger users_set_updated_at
before update on public.users
for each row
execute function public.set_updated_at();

drop trigger if exists restaurants_set_updated_at on public.restaurants;
create trigger restaurants_set_updated_at
before update on public.restaurants
for each row
execute function public.set_updated_at();

drop trigger if exists menu_items_set_updated_at on public.menu_items;
create trigger menu_items_set_updated_at
before update on public.menu_items
for each row
execute function public.set_updated_at();

drop trigger if exists bookings_set_updated_at on public.bookings;
create trigger bookings_set_updated_at
before update on public.bookings
for each row
execute function public.set_updated_at();

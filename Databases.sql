create database rest;

use rest;

create table if not exists vegfood(
	name varchar(50) primary key,
    price int,
    img varchar(500)
);
UPDATE vegfood
SET img = REPLACE(img, '/image', '');


select * from vegfood;
delete img from vegfood where price<1;

create table if not exists nonvegfood(
	name varchar(50) primary key,
    price int,
    img varchar(500),
    des varchar(500)
);
Set sql_safe_updates = 0;

select * from nonvegfood;


delete from nonvegfood where name in("Salmon Teriyaki","Seafood Paella","Shrimp Scampi","Prawn Masala","Beef Tacos");

drop table if exists nonvegfood;

create table if not exists cart(
	item varchar(50),
    price int,
    quant int,
    category varchar(30),
    id varchar(50)
);

select * from cart;
drop table cart;

select * from vegfood where name="Dal fry";

create table if not exists icecream(
	flavor varchar(50),
    price int,
    des varchar(100)
);
select * from icecream;
drop table icecream;

create table if not exists milkshakes(
	name varchar(50) primary key,
    price int,
    des varchar(100),
    img varchar(500)
);
select * from milkshakes;

create table if not exists juices(
	name varchar(50) primary key,
    price int,
    des varchar(100),
    img varchar(500)
);
select * from juices;

create table if not exists cakes(
	name varchar(50) primary key,
    price int,
    des varchar(100),
    img varchar(500)
);
select * from cakes;

create table if not exists orders(
	items varchar(500),
    price varchar(1000),
    customer varchar(100),
    mobile varchar(12),
    email varchar(100),
    address varchar(300),
    instruction varchar(500),
    response varchar(10) default 'pending',
    id varchar(50),
    userId varchar(50)
);

select * from orders;
drop table if exists orders;

create table if not exists admins(
	name varchar(30),
    email varchar(30),
    mobile varchar(30),
    password varchar(30)
);
select * from admins;

create table if not exists users(
	name varchar(100),
    mobile varchar(12),
    email varchar(100),
    address varchar(300),
    id varchar(100),
    password varchar(50)
);
select * from users;
drop table users;
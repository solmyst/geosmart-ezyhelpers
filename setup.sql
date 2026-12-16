begin;
create table localities (locality text primary key, pincode text not null, district text not null, lat double precision not null, lon double precision not null, state text not null);
insert into localities values ('Koramangala', '560034', 'Bangalore Urban', 12.9352, 77.6245, 'Karnataka'),
('Indiranagar', '560038', 'Bangalore Urban', 12.9784, 77.6408, 'Karnataka'),
('HSR Layout', '560102', 'Bangalore Urban', 12.9121, 77.6389, 'Karnataka'),
('BTM Layout', '560076', 'Bangalore Urban', 12.9166, 77.6101, 'Karnataka'),
('Whitefield', '560066', 'Bangalore Urban', 12.9698, 77.7427, 'Karnataka'),
('Marathahalli', '560037', 'Bangalore Urban', 12.9609, 77.7045, 'Karnataka'),
('Bellandur', '560103', 'Bangalore Urban', 12.9296, 77.6839, 'Karnataka'),
('Electronics City', '560100', 'Bangalore Urban', 12.848, 77.6551, 'Karnataka'),
('JP Nagar', '560078', 'Bangalore Urban', 12.9063, 77.5857, 'Karnataka'),
('Yelahanka', '560064', 'Bangalore Urban', 13.1007, 77.5963, 'Karnataka'),
('Mahadevapura', '560048', 'Bangalore Urban', 12.9927, 77.7031, 'Karnataka'),
('Sarjapur Road', '560034', 'Bangalore Urban', 12.9088, 77.6757, 'Karnataka'),
('Kalyananagar', '560043', 'Bangalore Urban', 13.0279, 77.6513, 'Karnataka'),
('Bannerghatta Road', '560076', 'Bangalore Urban', 12.8868, 77.6057, 'Karnataka'),
('Kasavanahalli', '560035', 'Bangalore Urban', 12.9048, 77.6821, 'Karnataka');
create table apartments (name text primary key, locality text not null, lat double precision not null, lon double precision not null , foreign key(locality) references localities(locality));
insert into apartments values ('Prestige Ozone', 'Whitefield', 12.9598, 77.7479),
('Sobha Dream Acres', 'Bellandur', 12.9391, 77.7377),
('Embassy Pristine', 'Bellandur', 12.921, 77.677),
('Salarpuria Sanctity', 'Marathahalli', 12.911, 77.6818),
('Prestige Shantiniketan', 'Whitefield', 12.9889, 77.7291),
('Akme Harmony', 'Bellandur', 12.9229, 77.6707),
('GR One And Only', 'Kasavanahalli', 12.89, 77.6765),
('L&T South City', 'Bannerghatta Road', 12.887, 77.596),
('Adarsh Palm Meadows', 'Whitefield', 12.9627, 77.7394),
('Godrej Air', 'Whitefield', 12.9875, 77.7117),
('Prestige Kingfisher Towers', 'Koramangala', 12.9726, 77.5963),
('Prestige Lakeside Habitat', 'Whitefield', 12.898, 77.737),
('Keerthi Signature', 'Whitefield', 12.975, 77.725),
('Prestige White Meadows', 'Whitefield', 12.9749, 77.7508),
('DNR Springleaf', 'Koramangala', 12.932, 77.634),
('Greenwood Regency', 'Mahadevapura', 12.9719, 77.6594),
('Purva Skydale', 'Bellandur', 12.8939, 77.6623),
('Nagarjuna Green Ridge', 'Sarjapur Road', 12.9155, 77.6388),
('SMR Vinay Estate', 'Kalyananagar', 13.0, 77.64),
('Sumadhura Shikharam', 'Marathahalli', 13.0153, 77.7003);
create table transit_pois (type text primary key, points jsonb not null, fetched_at timestamptz default now());
alter table localities enable row level security; revoke all on localities from anon, authenticated; grant select on localities to anon, authenticated; create policy read_sample on localities for select using (true);
alter table apartments enable row level security; revoke all on apartments from anon, authenticated; grant select on apartments to anon, authenticated; create policy read_sample on apartments for select using (true);
alter table transit_pois enable row level security; revoke all on transit_pois from anon, authenticated; grant select on transit_pois to anon, authenticated; create policy read_sample on transit_pois for select using (true);
grant all on transit_pois to service_role;
commit;
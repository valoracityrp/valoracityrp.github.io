-- Valora City Roleplay — first-run content. Runs only once (guarded by settings.seeded).
-- Edit everything afterwards in the Admin Panel.
INSERT INTO settings (key,value) SELECT * FROM (VALUES
('server','{"ip": "", "port": "30120", "max": 64, "state": "auto"}'),
('announcement','{"on": false, "text": "", "kind": "info", "anim": "slide", "link_label": "Read more", "link": "updates.html", "closable": true, "until": 0, "version": 0}'),
('automod','{"links": true, "spam": true, "caps": false, "invites": true, "words": ["scam"]}')
) WHERE NOT EXISTS (SELECT 1 FROM settings WHERE key='seeded');
INSERT INTO rule_sections (id,name,sort) SELECT * FROM (VALUES
(1,'General',0),
(2,'Roleplay',1),
(3,'Crime & Heists',2),
(4,'Police',3),
(5,'Vehicles',4),
(6,'Staff & Reports',5)
) WHERE NOT EXISTS (SELECT 1 FROM settings WHERE key='seeded');
INSERT INTO rules (section_id,title,text,keywords,sort) SELECT * FROM (VALUES
(1,'Respect everyone','No racism, hate speech, harassment or bullying — in the city, on the website or in community chat.','toxic, racism, harassment, bully, insult',0),
(1,'Age & microphone','Minimum age is [XX]+. A working mic is required to play.','age, mic, microphone, voice',1),
(1,'No cheats or exploits','Mod menus, glitches and duping are an instant ban. Found a bug? Report it to staff.','hack, cheat, mod menu, glitch, dupe, exploit, bug',2),
(1,'Allowed languages','In-city voice and chat: [LANGUAGES].','language, english, tagalog',3),
(2,'Stay in character','Keep out-of-character talk to a minimum while in the city.','ooc, in character, ic, fail rp',0),
(2,'No RDM','Never attack or kill another player without a valid roleplay reason.','rdm, random deathmatch, kill, shoot',1),
(2,'No VDM','Never use a vehicle as a weapon to run people over or ram them without a reason.','vdm, ram, run over, car kill',2),
(2,'No metagaming','Do not use information your character did not learn in-city (streams, Discord, calls).','meta, metagaming, stream, stream sniping',3),
(2,'No powergaming','Do not force actions on others or do things that are impossible in real life.','powergaming, force, unrealistic',4),
(2,'Value your life','React like your life matters. If you are held at gunpoint, act afraid.','fear rp, gunpoint, value life',5),
(2,'New Life Rule (NLR)','After you are downed and respawn, forget the situation and stay away for [X] minutes.','nlr, new life, respawn, death, revive',6),
(2,'No combat logging','Do not quit the game to escape an active roleplay situation.','combat log, alt f4, quit, disconnect, leave',7),
(3,'Police on duty','Every robbery and heist needs a minimum number of police on duty, shown in-city.','heist, robbery, cops, police count, bank',0),
(3,'Crew size','Maximum [X] criminals per heist, including lookouts.','crew, heist size, members, gang',1),
(3,'After a restart','No crime for the first [X] minutes after a city restart.','restart, tsunami, crime timer',2),
(3,'Hostages','Hostages must be real, unrelated players. No friends posing as hostages.','hostage, fake hostage, kidnap',3),
(3,'Safe zones','No crime inside hospitals, the police station or garages.','safe zone, hospital, garage, pd',4),
(4,'On duty only','Only on-duty police may use police tools, vehicles and the MDT.','police, cop, mdt, off duty',0),
(4,'No corrupt cops','Corruption storylines need staff approval first.','corrupt, dirty cop',1),
(4,'Fair pursuits','Use realistic force. Do not ram or shoot first without a reason.','chase, pursuit, pit',2),
(5,'Realistic driving','No supercars off-road or up mountains.','offroad, mountain, supercar, driving',0),
(5,'Parking','Use garages. Do not leave cars blocking roads or doors.','park, garage, block',1),
(6,'Use /report','Never argue rule breaks in-city. Use /report and keep playing.','report, staff, ticket',0),
(6,'Staff decisions','Decisions are final in the moment. Appeals go to the ticket system on our Discord.','appeal, ban appeal, support, unban',1)
) WHERE NOT EXISTS (SELECT 1 FROM settings WHERE key='seeded');
INSERT INTO features (title,category,description,icon,sort) SELECT * FROM (VALUES
('Multi-job (F5)','Jobs & Economy','Hold up to 4 jobs at once and switch between them any time — no need to quit one to try another.','briefcase',0),
('Player-owned businesses','Jobs & Economy','Shops, clothing stores and barbers can be owned by a business. Sales go to the company and the boss sets the prices.','shop',1),
('Billing & invoices','Jobs & Economy','Send bills to players or from your business. Unpaid business bills are collected automatically when they are overdue.','receipt',2),
('Crafting benches','Jobs & Economy','Craft items at benches around the city. Each bench has its own recipes, access and ingredients.','tool',3),
('Protected economy','Jobs & Economy','Every transaction is tracked so exploits and duped money get caught fast. Fair for everyone who grinds legit.','shield',4),
('Robberies & heists','Crime','Stores, Fleeca banks and big heists — Vangelico, Paleto, Pacific and Humane Labs — each with its own crew, item and police requirements.','vault',5),
('Gangs','Crime','Gangs run as their own organisations, with gang-only heists and their own chat in the city.','flag',6),
('Police department','Police','Full LEO toolkit: interaction menu, MDT, cuffs and tools as real items, and Bolingbroke jail where jail work cuts your sentence.','badge',7),
('Garages & impound','Vehicles','Public, job, gang, boat and air garages, a police impound, car keys on L and lockpicking for the brave.','car',8),
('Tuning & mechanics','Vehicles','Mechanics tune cars with a job-only tablet, plus engine swaps that really change how your car drives.','wrench',9),
('Appearance & clothing','Player & City','A full character creator with clothing, barber, tattoo and surgeon shops, saved outfits and a radial to take clothes off.','shirt',10),
('Custom HUD','Player & City','Drag every HUD element where you want it, pick from 6 vehicle HUD designs, and watch your stress level.','gauge',11),
('Business & gang chat','Player & City','Businesses and gangs post styled announcements to the city. /me shows above your head for people nearby.','chat',12),
('Cinema & TV screens','Player & City','Watch together on in-city screens and cinemas.','tv',13)
) WHERE NOT EXISTS (SELECT 1 FROM settings WHERE key='seeded');
INSERT INTO categories (id,name,staff_only,sort) SELECT * FROM (VALUES
(1,'INFORMATION',0,0),
(2,'COMMUNITY',0,1),
(3,'MARKETPLACE',0,2),
(4,'SUPPORT',0,3),
(5,'STAFF',1,4)
) WHERE NOT EXISTS (SELECT 1 FROM settings WHERE key='seeded');
INSERT INTO channels (category_id,name,topic,read_only,slowmode,sort) SELECT * FROM (VALUES
(1,'announcements','Read-only · staff posts',1,0,0),
(1,'server-status','Restarts and downtime',1,0,1),
(2,'general','Talk about anything in the city',0,0,0),
(2,'help','New player questions',0,0,1),
(2,'screenshots','Share your best shots',0,0,2),
(3,'trading','Buy and sell items and houses',0,30,0),
(3,'car-sales','Cars for sale',0,30,1),
(4,'help-desk','Quick questions for staff — tickets and appeals go to our Discord',0,0,0),
(5,'staff-only','Hidden from players',0,0,0),
(5,'mod-log','Every mute, kick and ban, automatically',1,0,1)
) WHERE NOT EXISTS (SELECT 1 FROM settings WHERE key='seeded');
INSERT INTO jobs (name,description,open,sort) SELECT * FROM (VALUES
('Police Department','Patrol the city, respond to calls and run investigations.',1,0),
('EMS','Save lives, run the hospital and respond to emergencies.',1,1),
('Mechanic','Repair and tune vehicles at the shop.',1,2),
('Staff team','Help players and keep the city fair.',0,3)
) WHERE NOT EXISTS (SELECT 1 FROM settings WHERE key='seeded');
INSERT INTO updates (type,title,body,pinned,author,created_at) SELECT * FROM (VALUES
('Announcement','Welcome to the new Valora City','Our old Discord is gone, so this website is our new home. Rules, updates and the community chat all live here now. Log in with Discord, set your avatar and say hi in #general.',1,'Owner',1797000000000)
) WHERE NOT EXISTS (SELECT 1 FROM settings WHERE key='seeded');
INSERT OR IGNORE INTO settings (key, value) VALUES ('seeded', '1');

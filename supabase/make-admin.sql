-- Run after you have created your own account on the website. It makes that account the admin and shows its profile.
update public.profiles set is_admin = true, approved = true, status = 'approved'
where id = (select id from auth.users where email = 'sandarulakshitha87@gmail.com');

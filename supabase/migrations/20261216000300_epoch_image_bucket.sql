-- Private storage bucket for rendered epoch images (staging drills).
-- Images are only served through the app (src/app/practice-image route), which
-- checks the user is signed in and allowed to see the exercise. No storage
-- policies are granted to browser roles, so direct access is refused.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('epoch-images', 'epoch-images', false, 2097152, array['image/png'])
on conflict (id) do nothing;

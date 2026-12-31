# DevSphere

Website for DevSphere: choose a developer agent, or customize the mix of skills you need, and hire through one team in Sri Lanka.

Plain HTML, CSS and JavaScript. There is nothing to install or build. Developer accounts use Supabase, and forms are sent by email through FormSubmit.

## Run it

Open `index.html` in a browser, or serve the folder:

```
python3 -m http.server 8000
```

## Pages

| File | Page |
| --- | --- |
| `index.html` | Landing page with the 3D code globe |
| `agents.html` | Developer Agents, with a filter |
| `customize.html` | Customize a developer |
| `work.html` | Our Work |
| `contact.html` | Contact |
| `profile.html` | Profile of W.A. Sandaru Lakshitha, or of any approved developer with `?id=` |
| `account.html` | Developers sign in, edit their profile and add projects |
| `admin.html` | Admin dashboard: applications, developers and contact details, messages, projects, notifications |

Scripts are in `assets/js`, shared styles in `assets/css/site.css` and images in `assets/img`. The header and footer are repeated in every page, so change them in every page. After changing a script or stylesheet, raise the `?v=` number after its name in the pages, so browsers fetch the new file.

## Developer accounts and messages

The site uses the Supabase project `devsphere`. Its address and publishable key are in `assets/js/config.js`; never put a secret key there. To build the database again elsewhere, run `supabase/schema.sql`, then `supabase/messages.sql`, then `supabase/admin.sql`.

- In Supabase, Authentication > Sign In / Providers > Email: turn off Confirm email, or keep it on and set up custom SMTP. Password reset emails need custom SMTP too.
- The owner creates an account on `account.html`, then runs `supabase/make-admin.sql` once. An admin who signs in goes to `admin.html`.
- New developers stay hidden until the admin approves them. After that, their profile edits and projects appear at once.
- Messages from the forms are saved in the `messages` table, shown to the admin on `admin.html`, and emailed through FormSubmit.

## Before launch

- Send one message from the contact page, then press the activation link that FormSubmit emails to the owner. Messages arrive after that.
- Replace the drawn project pictures with screenshots, and get each client's permission to show their name.

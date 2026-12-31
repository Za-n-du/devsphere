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
| `account.html` | Developers sign in, edit their profile and add projects; the admin approves developers |

Scripts are in `assets/js`, shared styles in `assets/css/site.css` and images in `assets/img`. The header and footer are repeated in every page, so change them in all six.

## Turn on developer accounts

1. Create a free project at supabase.com.
2. In SQL Editor, run `supabase/schema.sql`.
3. In Authentication > Sign In / Providers > Email, turn off Confirm email. (Or keep it on and set up custom SMTP, which password reset emails also need.)
4. Put the project URL and publishable key in `assets/js/config.js`. Never use a secret key there.
5. Create your own account on `account.html`, then run `supabase/make-admin.sql`.

New developers stay hidden until the admin approves them. After that, their profile edits and projects appear on the website at once.

## Before launch

- Send one message from the contact page, then press the activation link that FormSubmit emails to the owner. Messages arrive after that.
- Replace the drawn project pictures with screenshots, and get each client's permission to show their name.

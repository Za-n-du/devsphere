# DevSphere

Website for DevSphere: choose a developer agent, or customize the mix of skills you need, and hire through one team in Sri Lanka.

Plain HTML, CSS and JavaScript. There is nothing to install or build.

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
| `profile.html` | Profile of W.A. Sandaru Lakshitha |

Scripts are in `assets/js`, shared styles in `assets/css/site.css` and images in `assets/img`. The header and footer are repeated in every page, so change them in all six.

## Before launch

- The forms open the visitor's email app, or let them copy the message. Connect a form service or a server to receive messages directly.
- Add the other developers' names, photos and profiles in `agents.html`.
- Replace the drawn project pictures with screenshots, and get each client's permission to show their name.

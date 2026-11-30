# Putting the app online with Netlify

Netlify builds the app from GitHub and gives it an address you can open on a phone. Free plan is enough.

## Steps (about 10 minutes)

1. Sign in at netlify.com, choose **Add new site, Import an existing project**, pick **GitHub**, and select the `MySchoolJourney` repo. Netlify reads `netlify.toml`, so leave the build settings as they are.
2. Before deploying, open **Site configuration, Environment variables** and add the same two values you put in `app/.env.local`:
   - `VITE_NEON_AUTH_URL`
   - `VITE_NEON_DATA_API_URL`
3. Click **Deploy**. When it finishes you get an address like `https://something-1234.netlify.app`. You can rename it under **Domain management**.
4. In the Neon console, open **Auth** and add that address (for example `https://something-1234.netlify.app`) to the trusted origins or domains, the same place you added `http://localhost:5173`. Without this, sign-in on the live site is refused.
5. Open the live address on your phone, create an account or sign in, and check the Journey and My story screens.

Every `git push` to `main` rebuilds the site by itself.

## The iPhone check

Neon sets the sign-in cookie from its own domain, and Safari on iPhone can block cookies that come from a different domain than the site. Test sign-in on an iPhone (Safari, and Chrome on iPhone which uses the same engine):

- **Works:** nothing more to do.
- **Signs in but is signed out again straight away, or stays on the sign-in form:** this is the cookie problem. The fix is to serve sign-in from our own domain. That means a custom domain for the site, and sending sign-in requests through it. Tell me and I will build it.
- Android and desktop browsers are not affected.

## Notes

- The two Neon addresses are not secrets, but the database password and connection string are. Never put those in Netlify's variables for this app. The app does not use them.
- To try a change before it goes live, Netlify builds a preview address for every branch.

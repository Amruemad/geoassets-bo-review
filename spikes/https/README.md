# HTTPS for phones on the office LAN — SPIKE notes (TASK-005)

Notes only. Nothing was installed or configured.

## Why HTTPS is needed (D-039)

Browsers expose GPS (`navigator.geolocation`) and the live camera (`getUserMedia`) only to a **secure context**:
`https://…` or `http://localhost`. A phone opening `http://192.168.x.x` gets no GPS on Safari iOS or Chrome Android.
(A plain `<input type="file" accept="image/*" capture>` still opens the camera over HTTP, but GPS does not work, so HTTPS is required.)
The certificate must be **trusted by the phone**. A "proceed anyway" warning is not enough: iOS Safari and Chrome treat it as not secure, and staff should not be trained to click through warnings.

## Options

| | A. Caddy reverse proxy, `tls internal` (local CA) | B. `mkcert` local CA + the app server's own TLS | C. Certificate from the BO's IT (enterprise CA or public domain) |
|---|---|---|---|
| What runs | One small reverse proxy (single binary or container) in front of the app on :443 | Nothing extra; the app server loads `cert.pem`/`key.pem` | Caddy or the app server, with IT's certificate |
| Certificate | Caddy creates its own root CA (valid about 10 years) and renews the server certificate automatically | mkcert creates a root CA and one server certificate (valid 825 days, then regenerate by hand) | Issued by IT: internal CA (AD CS) or a public certificate for an internal name (Let's Encrypt DNS-01) |
| Phones | Install Caddy's `root.crt` once on each phone | Install mkcert's `rootCA.pem` once on each phone | **Nothing**, if phones are managed (MDM pushes the internal CA) or the certificate is public |
| Renewal work | None | Every 825 days (regenerate + restart) | IT's process (public: automatic with Caddy + DNS plugin) |
| Extra parts | Caddy | mkcert (only on the machine that makes the certificate) | Depends on IT |
| Risk | Root CA key on the server: protect the folder | Root CA key on whoever ran mkcert: keep it off the server or delete it | Lowest, uses IT's existing trust |

## Recommendation

1. **Ask the BO's IT first (one question):** "Do you have an internal certificate authority that your phones already trust (managed phones), or a company domain where you can add an internal DNS name and a certificate?" If **yes → option C**: no installs on phones.
2. **Otherwise → option A (Caddy `tls internal`)** for v1. One config file, automatic renewal, it also serves the built front end and proxies `/api` to the back end, and moving to option C later is a one-line change (`tls internal` → `tls cert.pem key.pem`). Option B is acceptable if the Phase 03 stack has no reverse proxy, but it adds a manual renewal every 825 days.

## Steps for option A (what the BO's IT does)

1. **Fixed address.** Give the BO machine a fixed LAN IP (DHCP reservation), e.g. `192.168.1.50`, and if possible an internal DNS name, e.g. `geoassets.<office-domain>`. Avoid `.local` names (mDNS, unreliable on Android).
2. **Firewall.** Allow inbound TCP 443 (and 80 for the redirect) on the BO machine, private network profile only.
3. **Caddyfile** (shipped with the app):
   ```
   geoassets.<office-domain>, 192.168.1.50 {
       tls internal
       reverse_proxy 127.0.0.1:<app-port>
   }
   ```
   The certificate lists both the name and the IP, so either works on phones.
4. **Export the root certificate** after the first start: Windows `%AppData%\Caddy\pki\authorities\local\root.crt` (in a container: `/data/caddy/pki/authorities/local/root.crt`). This file is public; the `root.key` next to it is secret and stays on the server.
5. **Install it on each phone once** (send it by e-mail/MDM or host it at a plain-HTTP page on the LAN):
   - **iPhone (Safari):** open the file → Settings → *Profile Downloaded* → Install. Then **Settings → General → About → Certificate Trust Settings → turn on full trust** for the root. Both steps are required.
   - **Android (Chrome):** Settings → Security (and privacy) → More security settings → Encryption & credentials → Install a certificate → **CA certificate** → pick the file. Chrome on Android trusts user-installed CAs for websites.
6. **Office PCs** that open the app by its LAN name also need the root in the Windows certificate store (Trusted Root Certification Authorities), via Group Policy or by hand. Opening it on the BO machine itself as `https://localhost` works without this.
7. **Check:** on a phone open `https://<name or IP>`, confirm the padlock (no warning), then allow location and confirm the GPS dot appears.

## Points for the Lead

- This choice affects packaging: with option A the deliverable includes a Caddy binary or container and a `Caddyfile`.
- The phone set-up (step 5) belongs in the user guide (Phase 06) with screenshots.
- Not tested on a real phone in this spike (no device available to the agent); QA must run step 7 in Phase 05.

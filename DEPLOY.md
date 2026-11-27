# Going live: Netlify + your Crazy Domains DNS

**Why Netlify:** it can host the whole domain (`nowyouknowit.com.au` and `www`) while your DNS **stays at Crazy Domains**. That means your Titan email and MailerLite records are never moved or re-typed. You change two website records and nothing else.

It's free for a site like this: hosting, HTTPS, the www → root redirect and the contact form (up to 100 messages a month) are all included.

> ⚠️ Don't change any DNS until you're ready, and do the DNS part in one sitting. If anything looks different from what's described here, stop and ask before saving.

---

## Part 1: put the site on Netlify (about 10 minutes, nothing changes for visitors yet)

1. Go to **netlify.com** and click **Sign up**. Choose **Sign up with GitHub**.
2. Click **Add new site → Import an existing project → GitHub**.
3. Allow Netlify to see the **nowyouknowit** repository, then select it.
4. Netlify reads the build settings from `netlify.toml`, so leave them as they are:
   - Build command: `npm run build`
   - Publish directory: `dist`
5. Click **Deploy**. After a minute or two you get an address like `random-name-123.netlify.app`. Open it and click around.
6. Give it a tidier name: **Site configuration → General → Site details → Change site name**, for example `nowyouknowit`. Your Netlify address becomes `nowyouknowit.netlify.app`. **Write this address down**, because you need it in Part 2.
7. **Contact form:** go to **Forms** and click **Enable form detection**, then deploy again (**Deploys → Trigger deploy → Deploy site**). Then go to **Forms → Form notifications → Add notification → Email notification** and enter `support@nowyouknowit.com.au`, so new messages land in your inbox.

From now on, every push to the `main` branch on GitHub updates the site automatically.

---

## Part 2: connect your domain

### 2a. Tell Netlify about the domain

1. In Netlify, go to **Domain management → Add a domain**.
2. Type `nowyouknowit.com.au` and click **Verify**, then **Add domain**.
3. When Netlify offers to use **Netlify DNS**, **don't**. Choose the option to keep your DNS where it is (external DNS).
4. Netlify then shows the records to add. You'll normally see:
   - an **A record** for the root (`@`) pointing to Netlify's load balancer, **`75.2.60.5`**
   - a **CNAME** for `www` pointing to **`nowyouknowit.netlify.app`** (your address from Part 1)

   If Netlify shows a different value, use what Netlify shows.

### 2b. Change the records at Crazy Domains

Log in to Crazy Domains, open **Domains**, choose `nowyouknowit.com.au`, and open its **DNS settings**. The wording in their menus may be slightly different.

**Before you change anything, take a screenshot of the whole DNS list.** That's your backup.

Make only these changes:

| # | Type | Host / Name | Change it from | Change it to |
|---|---|---|---|---|
| 1 | A | `@` (root, may show as blank or `nowyouknowit.com.au`) | `103.67.235.120` | **`75.2.60.5`** |
| 2 | CNAME | `www` | whatever it is now (often the parking address, or an **A** record to `103.67.235.120`) | **`nowyouknowit.netlify.app`** |

Notes:
- **Record 2:** if `www` is currently an **A** record, it can't simply be renamed to a CNAME. Delete **that one `www` A record** and add a new **CNAME**: host `www`, value `nowyouknowit.netlify.app`.
- If there's an **AAAA** record on `@` or `www` pointing at the parking page, it also belongs to the parking page. Tell me what it says before removing it.
- Leave TTL at the default.

**Do NOT touch these records. They run your email:**

| Type | Host | Value |
|---|---|---|
| MX | `@` | `mx1.titan.email` (priority 10) |
| MX | `@` | `mx2.titan.email` (priority 20) |
| TXT | `@` | `v=spf1 include:_spf.mlsend.com include:spf.titan.email ~all` |
| TXT | `titan1._domainkey` | Titan DKIM key |
| CNAME | `litesrv._domainkey` | `litesrv._domainkey.mlsend.com` (MailerLite DKIM) |
| TXT | `@` | `mailerlite-domain-verification=…` |

Save. Then compare the list with your screenshot: only rows 1 and 2 should be different.

### 2c. HTTPS and the www redirect

1. Back in Netlify (**Domain management**), wait for the domain to show as verified. DNS can take anywhere from a few minutes to a few hours.
2. Netlify then sets up a free HTTPS certificate on its own. Under **HTTPS**, check that it says the certificate is active.
3. Make sure `nowyouknowit.com.au` (not `www`) is the **primary domain**. Netlify then sends `www.nowyouknowit.com.au` to `nowyouknowit.com.au` automatically, and `netlify.toml` has the same rule as a backup.

---

## Part 3: check everything still works

1. Open **https://nowyouknowit.com.au** and **https://www.nowyouknowit.com.au**. Both should show the new site with a padlock, and the address bar should end up without `www`.
2. **Email check:**
   - send an email **to** `support@nowyouknowit.com.au` from another account and check it arrives
   - send one **from** it and check it isn't marked as spam
3. **MailerLite:** in MailerLite, the domain should still show as verified/authenticated.
4. Optional: at https://dnschecker.org, check the **MX** records for `nowyouknowit.com.au` still show `mx1.titan.email` and `mx2.titan.email`.
5. Update your Instagram and TikTok bio link to **https://nowyouknowit.com.au/links**.

## If something goes wrong

- **The website doesn't load:** wait an hour (DNS takes time), then check records 1 and 2 match the table exactly.
- **Email stops working:** compare the DNS list with your "before" screenshot, and put back any email record that changed. Website changes never need the MX, TXT or `_domainkey` records touched.
- **Undo the website change:** set the root A record back to `103.67.235.120`.

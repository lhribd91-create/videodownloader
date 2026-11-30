-- Fuller starter text for the five seeded pages. Each page is updated ONLY if it still holds the original one-line starter
-- from 0004, so anything you already edited in Admin > Pages is never touched. Pages stay DRAFT: review them, fill in the
-- [bracketed] details, ask a lawyer to check the legal pages, then publish in Admin > Pages.
update public.pages set content = $p$<p>MediaAura is a set of free online tools for working with video and audio links and files. It is built to be simple: open a tool, use it, and get on with your day. There is no account to create and nothing to install.</p>
<h2>What you can do here</h2>
<ul><li><strong>Check a link.</strong> Paste a public link from a supported platform and see whether it looks valid, along with the platform’s public preview where one is available.</li>
<li><strong>Find official options.</strong> Each tool explains how the platform itself lets you save, share or embed content.</li>
<li><strong>Convert your own files.</strong> Video to MP3 turns a video or audio file from your device into an MP3 right in your browser.</li></ul>
<h2>Our approach</h2>
<p>We keep things light on data. Video to MP3 runs on your device, so your files are not uploaded. Our other tools only need the link you paste. We do not host or store videos from other platforms, and we ask everyone to respect creators’ rights and each platform’s terms.</p>
<h2>Get in touch</h2>
<p>Have a question, an idea or a problem to report? Visit our <a href="/contact">contact page</a>. We would like to hear from you.</p>$p$
where slug = 'about' and status = 'draft' and content = '<p>Replace this starter text with your own description of MediaAura.</p>';

update public.pages set content = $p$<p>This policy explains what information MediaAura collects, why, and the choices you have. Please read it together with our <a href="/terms">Terms and Conditions</a>.</p>
<h2>Information we collect</h2>
<ul><li><strong>Usage information.</strong> When you visit a page or use a tool, we record the page, the tool and the time. To count visitors without following individuals, we create a hashed identifier from technical details such as your IP address and browser. It changes every day and is not used to identify you personally.</li>
<li><strong>Messages you send.</strong> If you use our contact form, we store your name, email address, subject and message so we can reply, along with a hashed form of your IP address to help prevent spam.</li>
<li><strong>Account information.</strong> If you create an account, we store your email address, your password in protected form, and basic account details such as when it was created.</li>
<li><strong>Links you paste.</strong> When you check a link, it is sent to our server to be validated and, where the platform allows it, to the platform’s public preview service. We do not use these links to build profiles of you.</li></ul>
<h2>Files you convert</h2>
<p>Video to MP3 works inside your browser. The file you choose stays on your device and is not uploaded to our servers.</p>
<h2>Cookies and third parties</h2>
<p>We use cookies that are needed to keep you signed in. If advertising is enabled on this site, Google AdSense may use cookies to show and measure ads, and you can manage ad personalisation in your Google settings. If a spam check is enabled on our forms, it is provided by Cloudflare Turnstile. Our database and sign-in are provided by Supabase. [Remove anything you do not use.]</p>
<h2>How we use information</h2>
<p>We use information to run and secure the site, understand which tools are useful, reply to your messages and prevent abuse. We do not sell your personal information.</p>
<h2>How long we keep it</h2>
<p>[Describe your retention periods, for example: contact messages are kept for up to 12 months.]</p>
<h2>Your choices</h2>
<p>You can ask us to access, correct or delete the personal information we hold about you, including your account and any messages you sent, by contacting us at [your-email@example.com]. Depending on where you live, you may have additional rights under local law.</p>
<h2>Children</h2>
<p>MediaAura is not directed at children under 13 and we do not knowingly collect their personal information.</p>
<h2>Changes to this policy</h2>
<p>We may update this policy from time to time. The “last updated” date at the top of the page shows when it last changed.</p>
<h2>Contact</h2>
<p>Questions about privacy? Use our <a href="/contact">contact page</a> or email [your-email@example.com].</p>$p$
where slug = 'privacy-policy' and status = 'draft' and content = '<p>MediaAura records anonymous page and tool usage using a hashed identifier, stores messages sent through the contact form, and stores your email address if you subscribe to the newsletter. Review and complete this policy for your jurisdiction before publishing.</p>';

update public.pages set content = $p$<p>By using MediaAura you agree to these terms. If you do not agree, please do not use the site.</p>
<h2>Using the site</h2>
<p>MediaAura provides free online tools. You may use them for lawful purposes only, and you are responsible for how you use them and for any content you work with.</p>
<h2>Your content and third-party platforms</h2>
<p>Only use our tools with content that you own or have permission to use. Videos, images and audio on other platforms belong to their creators and are covered by those platforms’ terms. MediaAura does not host content from other platforms, and our tools do not give you any right to it. Using a tool does not override a creator’s rights or a platform’s terms.</p>
<h2>Acceptable use</h2>
<p>Please do not:</p>
<ul><li>use the site to break the law or infringe anyone’s rights;</li>
<li>try to disrupt, overload or gain unauthorised access to the site or its systems;</li>
<li>use automated means to send large numbers of requests; or</li>
<li>send harmful, abusive or misleading content through our forms.</li></ul>
<h2>Accounts</h2>
<p>If you create an account, keep your password secure and tell us if you think it has been misused. We may suspend accounts that break these terms.</p>
<h2>Intellectual property</h2>
<p>The MediaAura name, design and original content belong to [Your name or company] or its licensors. Third-party names and logos belong to their owners and are used only to describe what a tool works with.</p>
<h2>No warranty</h2>
<p>The site and tools are provided “as is” and “as available”. We do not promise that they will always be available, error-free or suitable for your purpose, and we may change or remove a tool at any time.</p>
<h2>Limitation of liability</h2>
<p>To the extent permitted by law, [Your name or company] is not liable for any indirect or consequential loss arising from your use of the site.</p>
<h2>Changes and governing law</h2>
<p>We may update these terms, and the “last updated” date shows when. These terms are governed by the laws of [your country or state].</p>
<h2>Contact</h2>
<p>Questions about these terms? Visit our <a href="/contact">contact page</a>.</p>$p$
where slug = 'terms' and status = 'draft' and content = '<p>Replace this starter text with your own terms before publishing.</p>';

update public.pages set content = $p$<p>MediaAura respects intellectual property and expects its users to do the same.</p>
<h2>How our tools should be used</h2>
<p>Our tools are meant for content you own, content you have permission to use, and content available under a licence that allows it. Before you save, convert or share anything, make sure you have the right to do so.</p>
<h2>What we host</h2>
<p>We do not host or store videos, images or audio from other platforms. Our tools check links and point you to each platform’s official options, and Video to MP3 converts files on your own device.</p>
<h2>Original content on this site</h2>
<p>Text, design and graphics created for MediaAura are protected by copyright. You may link to our pages, but please do not copy them without permission. Third-party names and logos belong to their owners.</p>
<h2>Reporting an infringement</h2>
<p>If you believe content connected to this site infringes your copyright, please send us a notice using the steps on our <a href="/dmca">DMCA Policy</a> page. Include the address of the page and enough detail for us to find the material.</p>
<h2>Contact</h2>
<p>For other copyright questions, use our <a href="/contact">contact page</a>.</p>$p$
where slug = 'copyright-policy' and status = 'draft' and content = '<p>Replace this starter text with your own copyright policy before publishing.</p>';

update public.pages set content = $p$<p>We respond to notices of alleged copyright infringement that comply with the Digital Millennium Copyright Act (DMCA) and similar laws.</p>
<h2>Filing a notice</h2>
<p>Please send a written notice that includes:</p>
<ol><li>your physical or electronic signature, or that of a person authorised to act for the copyright owner;</li>
<li>a description of the copyrighted work you say has been infringed;</li>
<li>the web address of the material, with enough detail for us to find it;</li>
<li>your name, postal address, email address and telephone number;</li>
<li>a statement that you have a good-faith belief that the use is not authorised by the owner, its agent or the law; and</li>
<li>a statement, under penalty of perjury, that the information in your notice is accurate and that you are the owner or authorised to act for the owner.</li></ol>
<p>Send notices through our <a href="/contact">contact page</a> (choose “Copyright or DMCA request”) or to our designated agent: [Agent name], [postal address], [email address].</p>
<h2>What happens next</h2>
<p>We review complete notices and may remove or disable access to the material identified. We may share the notice with the person responsible for the material.</p>
<h2>Counter-notice</h2>
<p>If you believe material was removed by mistake or misidentification, you may send us a counter-notice with your signature, a description of the material and where it appeared, a statement under penalty of perjury that you believe the removal was a mistake, and your name, address, telephone number and consent to the jurisdiction of the courts in your area.</p>
<h2>Repeat infringers</h2>
<p>Where appropriate, we may suspend or close the accounts of users who repeatedly infringe copyright.</p>
<h2>Please note</h2>
<p>Knowingly sending a false notice can have legal consequences. If you are unsure whether material infringes, consider speaking to a lawyer first.</p>$p$
where slug = 'dmca' and status = 'draft' and content = '<p>Replace this starter text with your own DMCA policy and takedown contact before publishing.</p>';

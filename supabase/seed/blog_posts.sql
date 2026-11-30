-- Two starter blog posts. Run once in the Supabase SQL editor after migrations 0001-0008.
-- Safe to re-run: posts with the same slug are skipped. Edit or unpublish them later in Admin > Blog.
insert into public.categories(slug, name) values ('guides', 'Guides') on conflict (slug) do nothing;
insert into public.blog_posts(slug, title, excerpt, content, category_id, status, published_at, faq, word_count, reading_time)
select 'convert-video-to-mp3-in-your-browser', $t$How to convert a video to MP3 in your browser (without uploading it)$t$, $e$A step-by-step guide to turning a video or audio file into an MP3 on your own device, plus tips for better results.$e$, $c$<p>Sometimes you only need the sound: a lecture to listen to on the bus, a voice memo from a video call, or the audio from a clip you recorded yourself. Converting the file to MP3 makes it small, easy to share and playable almost anywhere. The good news is that you can do it right in your browser, with nothing to install.</p>
<h2>Why convert in the browser?</h2>
<p>Many converters ask you to upload your file to a server and wait. With MediaAura’s <a href="/video-to-mp3">Video to MP3 Converter</a>, the work happens on your own device. Your file is never uploaded to our servers, which is better for privacy and means you are not waiting on a slow upload.</p>
<h2>Step by step</h2>
<ol><li>Open the <a href="/video-to-mp3">Video to MP3 Converter</a>.</li>
<li>Choose a video or audio file from your device.</li>
<li>Tick the box to confirm that you own the file or have permission to convert it.</li>
<li>Press <strong>Convert to MP3</strong> and wait while the progress bar fills.</li>
<li>When it says Done, press <strong>Download MP3</strong>.</li></ol>
<h2>Tips for better results</h2>
<ul><li><strong>Start with the best source you have.</strong> Converting cannot add quality that the original does not contain.</li>
<li><strong>Give it time.</strong> Conversion uses your device’s processor, so long files take longer, especially on older phones and laptops. Closing other busy tabs helps.</li>
<li><strong>Keep the page open.</strong> If you leave or refresh while it is converting, you will need to start again.</li>
<li><strong>Check the result.</strong> Play the MP3 once before you delete the original file.</li></ul>
<h2>If something goes wrong</h2>
<ul><li><strong>The file is too large.</strong> The converter supports files up to 300 MB. Trim the video first or split it into parts.</li>
<li><strong>The file will not load.</strong> Try a different format or a desktop browser, which usually has more memory to work with.</li>
<li><strong>It stops part-way.</strong> Refresh the page and try again with fewer tabs open.</li></ul>
<h2>A note on rights</h2>
<p>Only convert files that you own or have permission to use, such as your own recordings, files you were given, or material with a licence that allows it. Audio and video made by other people is usually protected by copyright.</p>
<p>Ready to try it? Open the <a href="/video-to-mp3">Video to MP3 Converter</a>. If you hit a problem, <a href="/contact">tell us about it</a>.</p>$c$,
  (select id from public.categories where slug='guides'), 'published', now() - interval '0 days', $f$[{"q": "Is my file uploaded anywhere?", "a": "No. The conversion runs in your browser, so your file stays on your device."}, {"q": "What is the maximum file size?", "a": "The converter supports files up to 300 MB."}, {"q": "What quality is the MP3?", "a": "The converter uses a high-quality variable bitrate setting, which is suitable for everyday listening."}]$f$::jsonb, 373, 2
on conflict (slug) do nothing;
insert into public.blog_posts(slug, title, excerpt, content, category_id, status, published_at, faq, word_count, reading_time)
select 'save-and-share-videos-the-official-way', $t$How to save and share videos the official way$t$, $e$Most platforms already let you save, share or embed videos without third-party tools. Here is how to find those options, and what to do when a video cannot be saved.$e$, $c$<p>You find a great video and want to keep it or pass it on. Before you reach for a random website, it is worth knowing that most platforms already give you ways to do exactly that. Using them is safer, keeps the video quality intact, and respects the person who made it.</p>
<h2>Look for the platform’s own options</h2>
<ul><li><strong>Save or bookmark.</strong> Most apps let you save a video to a list so you can find it again later, without copying anything.</li>
<li><strong>Share a link.</strong> A link is often the best way to send a video to a friend. It always plays at the best quality and credits the creator.</li>
<li><strong>Embed it.</strong> Many platforms give you an embed option, so you can show a video on your own page while it is still hosted by the platform.</li>
<li><strong>Offline viewing.</strong> Some apps let you watch inside the app without a connection, and some offer this as part of a subscription.</li>
<li><strong>Creator downloads.</strong> Some creators turn on downloads for their own posts. If you see a download option, the creator has allowed it.</li></ul>
<h2>If the video is yours</h2>
<p>If you uploaded the video, you can usually get your own copy back. Look for a download option in your account’s content or studio page, or use the platform’s “download your data” feature in the account settings.</p>
<h2>When you need a copy of someone else’s video</h2>
<p>Ask the creator. A short, polite message often gets a yes, and you may be given the original file in better quality. You can also look for videos released under an open licence, such as Creative Commons, which says clearly how they may be reused.</p>
<h2>Why some videos cannot be saved</h2>
<p>If there is no save or download option, it usually means the creator turned it off, the video is private, or it includes licensed music or footage. It is not a bug, and it is not something a third-party site should be used to work around.</p>
<h2>How MediaAura can help</h2>
<p>Paste a public link into one of our tools and press <strong>Check link</strong>. You will see whether the link looks valid, a public preview where the platform provides one, and a short list of the official ways to save or share that content. Browse the tools on our <a href="/#tools">home page</a>.</p>
<h2>Staying safe</h2>
<p>Be careful with sites that ask you to install software, turn off protection or sign in with your account. Those are warning signs. If a site feels pushy, close it.</p>$c$,
  (select id from public.categories where slug='guides'), 'published', now() - interval '1 day', $f$[{"q": "Is it legal to download any public video?", "a": "Not necessarily. A video being public does not mean you have the right to copy it. Check the creator’s permission, the platform’s terms and the law where you live. This is general information, not legal advice."}, {"q": "Does MediaAura download videos from other platforms?", "a": "No. Our link tools check your link and point you to the platform’s official options. Video to MP3 only converts files that are already on your device."}]$f$::jsonb, 416, 3
on conflict (slug) do nothing;

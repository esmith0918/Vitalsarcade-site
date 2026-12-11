# Player feedback

Public form: https://tally.so/r/KpM6MM

Account editor: https://tally.so/forms/KpM6MM/edit

Submissions: https://tally.so/forms/KpM6MM/submissions

This is a separate form from the next-game vote. Existing voting and contact destinations are preserved. Only free Tally features are used, and Made with Tally branding remains visible.

## Contact and notifications

Use **hello@vitalsarcade.com** as Vitals Arcade's professional public contact address and feedback notification destination. This address forwards to the owner's existing inbox. Prefer the branded address for public-facing contact information.

Self email notifications for this feedback form are enabled on the free plan, with **To: hello@vitalsarcade.com**. The saved recipient and enabled setting were verified after reloading Tally on December 11, 2026. Respondent email remains optional.

## Form contents

- Title: Help us level up!
- Required five-star experience rating and single-choice category.
- Categories: General feedback; Report a bug; Suggest an idea; Educational accuracy.
- Optional long comments and email; no name, login, password or email verification.
- Hidden URL parameters: `game` and `version`.
- Warning: Please do not include sensitive medical or patient information.
- Button: Send feedback.
- Thank-you text: Thanks for helping us level up!
- Logo: existing Vitals Arcade icon from assets/logo/vitals-arcade-icon.png.
- Colors: background #08151C, accent #55C9F4, button #FFD166, button text #08151C.

## Game links

| Location | game | version |
| --- | --- | --- |
| Homepage Pharma Blocks card and Pharma Blocks | pharma-blocks | 0.3.1 |
| pH Rush | ph-rush | 0.13.0 |
| Pharma Force | pharma-force | 0.2 |
| Homepage footer | website | 2026-12-11 |

Update the version parameter when shipping a new game build. Use encodeURIComponent or URLSearchParams for new dynamic parameter values. Send only the game identifier and release version; do not append player identifiers, scores, medical information or email addresses.

## Standard embed

```html
<iframe data-tally-src="https://tally.so/embed/KpM6MM?alignLeft=1&amp;dynamicHeight=1&amp;game=website&amp;version=2026-12-11"
  loading="lazy" width="100%" height="1048" frameborder="0"
  marginheight="0" marginwidth="0" title="Help us level up!"></iframe>
<script>
var d=document,w="https://tally.so/widgets/embed.js",
v=function(){
  if(typeof Tally!=="undefined") Tally.loadEmbeds();
  else d.querySelectorAll("iframe[data-tally-src]:not([src])").forEach(function(e){
    try {
      if(/^https?:$/.test(new URL(e.dataset.tallySrc,d.baseURI).protocol))
        e.src=e.dataset.tallySrc;
    } catch(r) {}
  });
};
if(typeof Tally!=="undefined") v();
else if(!d.querySelector('script[src="'+w+'"]')){
  var s=d.createElement("script");
  s.src=w; s.onload=v; s.onerror=v; d.body.appendChild(s);
}
</script>
```

Replace `game` and `version` with the game identifier and actual build version. Use `&amp;` inside HTML attributes. The form title and navy background are visible. Dynamic height is enabled, Tally branding is retained, and no custom domain or paid styling is required. The existing website uses direct HTTPS links so Tally loads only after a player clicks feedback.

## Verification

On December 11, 2026, a separate browser showing Tally's Log in and Sign up links submitted a 5-star General feedback response with comments and email blank. The public form displayed Form submitted and Thanks for helping us level up! The verification URL used game=anonymous-test and version=verification-2026-12-11 to distinguish the test response from player feedback. No existing forms were changed or deleted.

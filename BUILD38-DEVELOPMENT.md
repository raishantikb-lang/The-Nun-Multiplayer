# Build 38 development

This branch is intentionally separate from the working Build 37 release. Do not deploy as a finished release until browser and two-device tests pass.

## Implemented for development testing

- Solo role selector, existing student bot assigned its escape task, third-person camera with wall obstruction check, walk/run toggle, always-available hammer-shaped **tag** control, door control, five-day round progression, existing prayer animation, role-specific ending text.
- Existing bot escape path reused, guide/follow pauses bypassed in solo Nun mode; scissors puzzle gets a dedicated approach. Autonomous completion of every puzzle is not yet verified. No claim that multiplayer Nun mode or new 3D story is complete.
- Detailed new asset credits in README and both credit views. All five uploaded GLBs have rigs, four have authored animation clips. Model bytes are not included in this branch yet. The baby needs a pose/attachment animation.

## Planned remaining work

- Two-player role selection in public/private room creation; mutually exclusive host and guest Nun options, host always player one, classic co-op default. Server-authoritative role assignment and reconnection, no extra bot in asymmetric two-player rooms.
- Third-person Nun role for either network player; synchronize movement and existing animation state independently of room host; capture as non-graphic game tag and round reset. Verify full autonomous student objective sequence and both endings, including a prayer-only final scene.
- View Story above Play Solo: eight sisters, four Enda and four Philippa. Madeline overhears the two supplied lines near the laundry stairs. Fade to “After Some Time”; Rod receives the baby near the open shutter; Madeline witnesses it, followed by an implied off-screen confrontation and a quiet aftermath. Non-graphic cinematic, no depiction of killings or restrained victims. Label as unofficial fangame interpretation. Add skip and return to menu, subtitles, authored clips and transitions after assets can be uploaded.

## Verification required

- Real Android playtest of camera collision, walk/run, tag UI, doors, AI pathfinding, reset, prayer and escape. Check classic solo/co-op regression. Test separate deployment before changing main.

## Revision 2

Added mutually exclusive host/guest Nun role checkboxes, server-stored role and slot assignment, player-controlled Nun pose relay for either slot, role-specific puzzle permissions and tag-based day progression. The student view renders the Nun once, rather than an additional student model. Added View Story as a timed subtitle storyboard preview only. The actual 3D story models are not yet in the repository. Browser and real two-device tests remain necessary.

## Revision 3

Fixed host fallback and autonomous solo-bot protect behavior. Mock server tests passed for both role assignments, authorization, stale-day tags, pose relay and host-slot retention. Actual browser and live network tests are still outstanding.

## Revision 4 — cinematic integration

Replaced the text-only storyboard with an on-demand Three.js 3D story renderer using the original school geometry, supplied GLB rigs, four Enda/four Philippa instances, authored idle/dialogue clips, baby handover, staircase reaction, fade and skip. The story is a non-graphic fan interpretation. Exact staging is computed from real floor/collision data; browser rendering and character orientation have not yet been playtested. The renderer requires network access to the pinned Three.js 0.160.1 CDN. It first attempts `/story-assets.zip`; when absent, it accepts the verified original archive locally without sending it anywhere. The five GLBs have not been committed to GitHub. The archive must be installed as `public/story-assets.zip` for normal public playback without file selection. Added a vector hammer-shaped tag icon and a student escape-camera sequence for Nun mode. Existing prayer-only final scene retained. Do not promote to main until the archive is installed and device tests pass.

## Revision 5 — individual model upload

The story loader now checks the five original GLBs in `public/` individually (rod.glb, enda.glb, phillipa.glb, baby_fully_rigged.glb, young_evilnun.glb), verifying each original SHA-256 and length. If unavailable, it falls back to the existing ZIP and local-file picker. The original model bytes have not changed. Actual cinematic playtesting and deployment remain outstanding.

## Revision 6 — Base64 text uploads

Each original GLB may also be provided as a corresponding `.txt` containing standard Base64, with optional whitespace. Binary GLB and text models can be mixed. The loader verifies decoded byte length, GLB header, and SHA-256 before parsing. No model content or texture quality is changed. The ZIP and local ZIP selection remain fallback paths. Upload the five text files individually to `public/` if the binary upload fails. Device testing and deployment remain pending.

## Revision 7 — assets installed, public test candidate

The five Base64 model files are present with matching Git blob SHA-1 values and decoded original SHA-256 values. Updated the version to `ritual-38`, revision 7, corrected credits, and stopped the autonomous student from falling back to follow behavior when a prerequisite is unavailable. Syntax and simulated server role checks passed. Main is updated as a public test candidate at the project owner's direction; no claim of finished device testing is made. Keep the stable Build 37 commit available for rollback.

## Revision 10 — story and Nun animation fixes

Decode story models one at a time. Retry the actual rig and animation data without textures if embedded texture decoding fails, then try the original Enda model. Story time and temporary ambience start only after successful first-frame rendering; a blocked audio autoplay has an explicit enable button. Frame rendering failures go to the subtitle-only fallback rather than silently closing. Manual Nun animations keep the final frame briefly, can be cancelled using their own button, and only a completed valid game tag advances the day. Browser rendering, Android and live multiplayer testing remain outstanding.

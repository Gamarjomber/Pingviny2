# RC29 — Tactical Formation

Scope: scatter placement only. No changes to movement, classes, combat, aggro, crossfire, pickup or transfer rewards.

The cone points from the leader toward the centroid of the cut segment. Preferred depth is a fixed fraction of the near/far range, independent of which other classes are cut. Signed lateral preference is a fraction of the cone half-angle. Knights center front; warriors front; samurai front flank; rogues outer flank; priests and bards center; archers middle flank; mages and gunners near the leader. Identical classes fan out around their zone. Side choices are relative to the cone, not world coordinates; no combat RNG consumed. Single cat retains 60/30 default distance.

Placement is a bounded heuristic, not hard slots. It tries front-first, rear-first and central-first assignment before widening fallback geometry. Keep 50 world units between pickup centers by default (existing independent collection contract). Shift requests half the radial range; crowded groups can expand, but the compact fallback cannot exceed the ordinary layout's extent. Existing obstacle, LOS, ally, pickup and atomic transfer safety checks remain. In cramped terrain, prefer safety to the class pattern; final emergency pass may relax pickup-circle spacing but never body separation.

No active repositioning after landing. Fixed zones are not a new aggro rule. No catalyst or combo system added in this build.

Verification: `npm run verify`, `npm run verify:deployment`, `npm run verify:wing`, `npm run verify:repro`. New targeted checks intentionally fail on RC28 for permutation invariance and support-only depth. See fresh reports in verification/.

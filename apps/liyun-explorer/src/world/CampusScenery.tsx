import { memo } from 'react';
import { SCENERY_ART } from './sceneryArt';
import './campus-scenery.css';

/** Decorative only: paper/map below, location and landmarks above. */
export default memo(function CampusScenery() {
  return <div className="campus-scenery" data-testid="campus-scenery" aria-hidden="true">
    <div className="scenery-structure scenery-depth">
      <img src={SCENERY_ART.structure} alt="" decoding="async" draggable={false} />
    </div>
    <div className="scenery-sprite scenery-ginkgo scenery-depth">
      <img className="scenery-branch" src={SCENERY_ART.ginkgo} alt="" decoding="async" draggable={false} />
    </div>
    <div className="scenery-sprite scenery-maple scenery-depth">
      <img className="scenery-branch" src={SCENERY_ART.maple} alt="" decoding="async" draggable={false} />
    </div>
    <div className="scenery-sprite scenery-cloud-far scenery-depth">
      <img className="scenery-cloud" src={SCENERY_ART.cloud} alt="" decoding="async" draggable={false} />
    </div>
    <div className="scenery-sprite scenery-cloud-near scenery-depth">
      <img className="scenery-cloud" src={SCENERY_ART.cloud} alt="" decoding="async" draggable={false} />
    </div>
  </div>;
});

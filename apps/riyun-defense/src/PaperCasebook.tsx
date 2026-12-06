import motif from './assets/evidence/paper-iterations/motif.webp';
import leaves from './assets/evidence/paper-iterations/leaves.webp';
import reveal from './assets/evidence/paper-iterations/reveal.webp';
import peer from './assets/zhiye/peek-magnifier.webp';
import reject from './assets/zhiye/peek-no.webp';
import delight from './assets/zhiye/peek-stars.webp';
import './scene-acting.css';

const cases = [
  { id: 'first', commit: '72a5305', caption: '浅纸留白，添一点叶脉', photo: motif, reaction: peer, action: '知野举着放大镜，好奇地看' },
  { id: 'second', commit: '5c50604', caption: '叶片堆叠，盖住了地图', photo: leaves, reaction: reject, action: '知野着急摆手，示意这版太乱' },
  { id: 'third', commit: 'e01e21a', caption: '裁出已探索区域的轮廓', photo: reveal, reaction: delight, action: '知野眼睛亮起星星，笑着认可这版' },
] as const;

export function PaperCasebook({ perform }: { perform: boolean }) {
  return (
    <div className="paper-casebook" data-perform={perform}>
      {cases.map((item) => (
        <figure key={item.commit} className={`paper-case paper-case--${item.id}`}>
          <div className="paper-case-reaction">
            <img src={item.reaction} alt={item.action} draggable="false" />
          </div>
          <div className="paper-case-print">
            <img src={item.photo} alt={item.caption} draggable="false" />
            <figcaption><code>{item.commit}</code><span>{item.caption}</span></figcaption>
          </div>
        </figure>
      ))}
      <p className="paper-case-source">同一镜位重放三个历史版本，叶片方案在 <code>21ab8e0</code> 回退</p>
    </div>
  );
}

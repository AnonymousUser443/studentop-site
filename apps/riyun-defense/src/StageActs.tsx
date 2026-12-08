import game from './assets/zhiye/acts/game.webp';
import lake from './assets/zhiye/acts/lake.webp';
import bike from './assets/zhiye/acts/bike.webp';
import post from './assets/zhiye/acts/post.webp';
import player from './assets/zhiye/acts/player.webp';
import developer from './assets/zhiye/acts/developer.webp';
import brush from './assets/zhiye/acts/brush.webp';
import pressSeal from './assets/zhiye/acts/press-seal.webp';
import presentScreen from './assets/zhiye/acts/present-screen.webp';
import director from './assets/zhiye/acts/director.webp';
import codex from './assets/zhiye/acts/codex.webp';
import pack from './assets/zhiye/acts/pack.webp';
import launch from './assets/zhiye/acts/launch.webp';
import maintain from './assets/zhiye/acts/maintain.webp';
import bow from './assets/zhiye/acts/bow.webp';
import { PaperTheatre } from './PaperTheatre';
import './stage-acts.css';

const poses = {
  game: [game, '知野盘腿坐在坐垫上玩掌机'],
  lake: [lake, '知野和大白鹅、柯尔鸭一起趴在画框边，垂下一只手指向北湖'],
  bike: [bike, '知野骑着竹青色自行车驶入画面'],
  post: [post, '知野拿着盖有朱印的信封，开心地眯起眼睛'],
  player: [player, '玩家知野专心玩掌机'],
  developer: [developer, '开发者知野在笔记本电脑上编辑'],
  brush: [brush, '知野抱着一支大毛笔，笔尖指向工坊画面'],
  press: [pressSeal, '知野双手捧着一枚朱砂方印，朝观众盖印'],
  present: [presentScreen, '知野歪身眨眼，一手指向右侧屏幕，一手托起演示画面'],
  director: [director, '知野摊开草图，为 Codex 指明创作方向'],
  codex: [codex, 'Q 版 Codex，银发、双角、淡紫龙翼和尾巴，正根据图纸操作键盘'],
  pack: [pack, '知野抱着打包完成的发布箱'],
  launch: [launch, '知野扳下发布开关'],
  maintain: [maintain, '知野查看健康状态，在检查表上做记录'],
  bow: [bow, '知野向观众拱手行礼'],
} as const;

export function Actor({ pose, decorative = false }: { pose: keyof typeof poses; decorative?: boolean }) {
  const [src, alt] = poses[pose];
  return <img className={`stage-actor stage-actor--${pose}`} src={src} alt={decorative ? '' : alt} draggable="false" />;
}

export function StageAct({ scene, animate }: { scene: string; animate: boolean }) {
  switch (scene) {
    case 'overview': return <Actor pose="game" />;
    case 'journey': return <Actor pose="bike" />;
    case 'journey-collect': return <Actor pose="post" />;
    case 'culture':
    case 'culture-paper':
      return <PaperTheatre revealed={scene === 'culture-paper'} animate={animate} />;
    case 'culture-seal':
      return (
        <div className="seal-theatre">
          <div className="seal-press">
            <Actor pose="press" />
            <span className="seal-face" aria-hidden="true">知野</span>
          </div>
          <div className="theatre-imprint" aria-label="知野朱印">知野</div>
          <div className="seal-impact" aria-hidden="true" />
        </div>
      );
    case 'finale':
      return (
        <div className="theatre-host">
          <Actor pose="present" />
          <p>请大家看大屏演示吧～</p>
        </div>
      );
    case 'human-intent':
      return (
        <div className="design-duet">
          <Actor pose="director" />
          <div className="design-thread" aria-hidden="true"><i /><i /><i /></div>
          <Actor pose="codex" />
          <span className="duet-name duet-name--director">知野</span>
          <span className="duet-name duet-name--codex">Codex</span>
        </div>
      );
    case 'curtain-call':
      return (
        <div className="curtain-performance">
          <div className="curtain-light" aria-hidden="true" />
          <div className="curtain-leaves" aria-hidden="true"><i /><i /><i /><i /><i /></div>
          <div className="curtain-mark" aria-hidden="true" />
          <Actor pose="bow" />
        </div>
      );
    default: return null;
  }
}

import game from './assets/zhiye/acts/game.webp';
import lake from './assets/zhiye/acts/lake.webp';
import bike from './assets/zhiye/acts/bike.webp';
import post from './assets/zhiye/acts/post.webp';
import player from './assets/zhiye/acts/player.webp';
import developer from './assets/zhiye/acts/developer.webp';
import brush from './assets/zhiye/acts/brush.webp';
import disguise from './assets/zhiye/acts/disguise.webp';
import discovered from './assets/zhiye/acts/discovered.webp';
import startled from './assets/zhiye/acts/startled.webp';
import introduce from './assets/zhiye/acts/introduce.webp';
import director from './assets/zhiye/acts/director.webp';
import codex from './assets/zhiye/acts/codex.webp';
import pack from './assets/zhiye/acts/pack.webp';
import launch from './assets/zhiye/acts/launch.webp';
import maintain from './assets/zhiye/acts/maintain.webp';
import bow from './assets/zhiye/acts/bow.webp';
import './stage-acts.css';

const poses = {
  game: [game, '知野盘腿坐在坐垫上玩掌机'],
  lake: [lake, '知野和大白鹅、柯尔鸭一起趴在画框边，垂下一只手指向北湖'],
  bike: [bike, '知野骑着竹青色自行车驶入画面'],
  post: [post, '知野拿着盖有朱印的信封，开心地眯起眼睛'],
  player: [player, '玩家知野专心玩掌机'],
  developer: [developer, '开发者知野在笔记本电脑上编辑'],
  brush: [brush, '知野抱着一支大毛笔，笔尖指向工坊画面'],
  disguise: [disguise, '知野换上女装汉服，在宣纸后以袖掩面'],
  discovered: [discovered, '宣纸揭开，被认出的知野睁大眼睛，双手惊讶地抬起'],
  startled: [startled, '朱印落在身边，同一身汉服的知野吓得向后一跳'],
  introduce: [introduce, '知野擦擦额头，指向右侧大屏'],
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

export function StageAct({ scene }: { scene: string }) {
  switch (scene) {
    case 'overview': return <Actor pose="game" />;
    case 'journey': return <Actor pose="bike" />;
    case 'journey-collect': return <Actor pose="post" />;
    case 'culture':
    case 'culture-paper':
      return (
        <div className="paper-theatre" data-revealed={scene === 'culture-paper'}>
          <Actor pose="disguise" decorative={scene === 'culture-paper'} />
          {scene === 'culture-paper' && <Actor pose="discovered" />}
          <div className="theatre-veil" aria-hidden="true" />
          {scene === 'culture-paper' && <div className="theatre-surprise" aria-hidden="true">！</div>}
        </div>
      );
    case 'culture-seal':
      return (
        <div className="seal-theatre">
          <div className="theatre-imprint"><span>知野</span></div>
          <div className="seal-ripple" aria-hidden="true" />
          <Actor pose="startled" />
        </div>
      );
    case 'finale':
      return (
        <div className="theatre-host">
          <Actor pose="introduce" />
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

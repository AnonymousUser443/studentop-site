import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Presenter } from './Presenter';
import { Projection } from './Projection';
import { Launch } from './Launch';
import './viewport-base.css';
import './stage.css';
import './sandbox.css';
import './exhibition.css';
import './player.css';
import './scene-composition.css';

const session = new URLSearchParams(location.search).get('presenter');

createRoot(document.getElementById('root')!).render(
  <Launch><StrictMode>{session === null ? <Projection /> : <Presenter session={session} />}</StrictMode></Launch>,
);

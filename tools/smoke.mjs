// Local smoke playtest: title -> class select -> map -> combat -> a card -> end turn.
import { Cdp, sleep } from './cdp.mjs';

const cdp = await Cdp.launch({ url: 'http://127.0.0.1:8080/', width: 1280, height: 720 });
try {
  await cdp.waitFor('.title-screen');
  console.log('title ok');
  await cdp.click('[data-action="new-run"]');
  await cdp.waitFor('.class-select');
  console.log('class select ok');
  await cdp.click('[data-action="select-class"][data-class="pyreborn"]');
  await cdp.click('[data-action="begin-run"]');
  await cdp.waitFor('.map-screen');
  console.log('map ok', await cdp.eval('document.querySelectorAll("[data-action=enter-node]").length'));
  await cdp.click('[data-action="enter-node"]');
  await cdp.waitFor('.combat-shell');
  console.log('combat ok', await cdp.eval('document.querySelectorAll(".hand-slot").length'));
  const played = await cdp.eval(`(()=>{
    const cards=[...document.querySelectorAll('.hand-slot .card:not(.disabled)')];
    if(!cards.length) return 'none';
    cards[0].click();
    return document.querySelector('.hand-slot') ? 'clicked' : 'clicked';
  })()`);
  console.log('card click', played);
  await sleep(600);
  console.log('after card, targeting?', await cdp.eval('!!document.querySelector(".lane-targetable, .enemy-card.targetable")'));
  // Play any remaining affordable non-target card, then end turn.
  await cdp.eval(`(()=>{
    const card=document.querySelector('.hand-slot .card:not(.disabled)');
    if(card) card.click();
  })()`);
  await sleep(400);
  await cdp.click('[data-action="end-turn"]');
  await sleep(1400);
  console.log('phase after end turn', await cdp.eval('document.querySelector(".combat-shell")?.className'));
  console.log('errors', cdp.errors());
  await cdp.shot('tmp/smoke.png');
} finally {
  await cdp.close();
}

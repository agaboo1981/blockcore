// BlockCore — the three things on the landing page that work:
// the scheduler, the throughput model, and the shard map.

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- 1. the scheduler ----------

// Sixteen lanes of one batch. Each lane names the transaction, the call it made
// and the storage key it touched. Two lanes on one key is the collision.
const LANES = [
  { tx: '0x8f24c1', method: 'swap',     gas: 21, key: '0x41f2' },
  { tx: '0x3a7d09', method: 'transfer', gas: 21, key: '0x2db1' },
  { tx: '0xc41e88', method: 'mint',     gas: 62, key: '0x7a03' },
  { tx: '0x90bb15', method: 'swap',     gas: 21, key: '0x5cd9' },
  { tx: '0x2ee740', method: 'bridge',   gas: 88, key: '0xd120' },
  { tx: '0x77c301', method: 'vote',     gas: 34, key: '0xe994' },
  { tx: '0x15f9ab', method: 'transfer', gas: 21, key: '0x8b5e' },
  { tx: '0xa08d2f', method: 'stake',    gas: 45, key: '0x179f' },
  { tx: '0x63b7c4', method: 'transfer', gas: 21, key: '0x41f2' },
  { tx: '0xde1f60', method: 'claim',    gas: 39, key: '0x2db1' },
  { tx: '0x4c92ea', method: 'swap',     gas: 21, key: '0x7a03' },
  { tx: '0x8206b3', method: 'burn',     gas: 27, key: '0x5cd9' },
  { tx: '0xf31d57', method: 'mint',     gas: 62, key: '0xd120' },
  { tx: '0x6a4c88', method: 'vote',     gas: 34, key: '0xe994' },
  { tx: '0x29e0fd', method: 'bridge',   gas: 88, key: '0x8b5e' },
  { tx: '0xb5731c', method: 'transfer', gas: 21, key: '0x179f' },
];

// A second half for 32 threads: the same storage keys, so the collisions double.
const SECOND = LANES.map((lane) => {
  const mixed = (parseInt(lane.tx.slice(2), 16) ^ 0x5a5a5a) >>> 0;
  return Object.assign({}, lane, { tx: '0x' + mixed.toString(16).padStart(6, '0').slice(-6) });
});

const HEAVIEST = 88;

const laneList = document.getElementById('lanes');
const clock = document.getElementById('sched-clock');
const footNote = document.querySelector('.scheduler__foot > span');

// The lanes that read a key an earlier lane already touched. Those are the replays.
function collisionsIn(lanes) {
  const seen = new Set();
  const hits = [];
  lanes.forEach((lane, index) => {
    if (seen.has(lane.key)) hits.push(index);
    else seen.add(lane.key);
  });
  return hits;
}

function laneRow(lane, number) {
  const row = document.createElement('li');
  row.className = 'lane';
  row.dataset.state = 'committed';
  row.innerHTML =
    '<span class="lane__no"></span>' +
    '<span class="lane__tx"></span>' +
    '<span class="lane__method"></span>' +
    '<span class="lane__load"><span></span></span>' +
    '<span class="lane__key"></span>' +
    '<span class="lane__state">committed</span>';
  row.children[0].textContent = String(number);
  row.children[1].textContent = lane.tx;
  row.children[2].textContent = lane.method;
  row.children[3].firstElementChild.style.width = Math.round((lane.gas / HEAVIEST) * 100) + '%';
  row.children[4].textContent = lane.key;
  return row;
}

let runToken = 0;

function runScheduler(state) {
  if (!laneList) return;
  const token = ++runToken;
  const { batch, threads } = state;
  const lanes = threads === 32 ? LANES.concat(SECOND) : LANES;
  const wanted = Math.max(1, Math.round(batch / 600));
  const losers = collisionsIn(lanes).slice(0, wanted);

  laneList.replaceChildren(...lanes.map((lane, index) => laneRow(lane, index + 1)));

  const batchChip = document.getElementById('sched-batch');
  const threadChip = document.getElementById('sched-threads');
  if (batchChip) batchChip.textContent = batch.toLocaleString('en-US');
  if (threadChip) threadChip.textContent = String(threads);

  const rows = [...laneList.children];
  const execution = Math.round((320 + (batch / 2048) * 60) * (threads === 32 ? 0.55 : 1));
  const finality = 400 + execution;

  if (footNote) {
    const label = losers.length === 1 ? `lane ${losers[0] + 1}` : `lanes ${losers.map((i) => i + 1).join(', ')}`;
    footNote.textContent =
      `${losers.length} collision${losers.length === 1 ? '' : 's'} on ${label}. ` +
      `The ${losers.length === 1 ? 'loser' : 'losers'} replayed in 1.8 ms.`;
  }

  const settle = () => {
    if (clock) {
      clock.textContent = `${finality} ms`;
      clock.dataset.running = 'false';
    }
    for (const index of losers) {
      const row = rows[index];
      if (!row) continue;
      row.dataset.state = 'replay';
      row.lastElementChild.textContent = 'replayed';
    }
  };

  if (reduced) {
    settle();
    return;
  }

  if (clock) {
    clock.textContent = '0 ms';
    clock.dataset.running = 'true';
  }
  for (const index of losers) {
    const row = rows[index];
    if (!row) continue;
    row.dataset.state = 'committed';
    row.lastElementChild.textContent = 'committed';
  }

  window.setTimeout(() => {
    if (token !== runToken) return;
    for (const index of losers) {
      const row = rows[index];
      if (!row) continue;
      row.dataset.state = 'conflict';
      row.lastElementChild.textContent = 'conflict';
    }
  }, 220);

  window.setTimeout(() => {
    if (token === runToken) settle();
  }, 980);

  const started = performance.now();
  const spin = (now) => {
    if (token !== runToken) return;
    const t = Math.min(1, (now - started) / 980);
    const eased = 1 - Math.pow(1 - t, 3);
    if (clock) {
      clock.textContent = `${Math.round(finality * eased)} ms`;
      clock.dataset.running = t < 1 ? 'true' : 'false';
    }
    if (t < 1) requestAnimationFrame(spin);
  };
  requestAnimationFrame(spin);
}

const batchInput = document.getElementById('batch');
const batchValue = document.getElementById('batch-value');
const threadSwitch = document.querySelector('.switch');

if (batchInput) {
  const state = { batch: Number(batchInput.value), threads: 16 };

  const update = () => runScheduler(state);

  batchInput.addEventListener('input', () => {
    state.batch = Number(batchInput.value);
    if (batchValue) batchValue.textContent = state.batch.toLocaleString('en-US');
  });
  batchInput.addEventListener('change', update);

  // First run, so what the visitor sees is executed rather than printed.
  window.setTimeout(update, 80);

  if (threadSwitch) {
    threadSwitch.addEventListener('click', (event) => {
      const button = event.target.closest('button[data-threads]');
      if (!button) return;
      state.threads = Number(button.dataset.threads);
      for (const other of threadSwitch.querySelectorAll('button')) {
        other.setAttribute('aria-pressed', String(other === button));
      }
      update();
    });
  }
}

// ---------- 2. the throughput model ----------

const SHARDS = 8;
const LANES_PER_SHARD = 16;
const EXECUTIONS_PER_LANE_MS = 1000 / 1.2;
const PEAK = SHARDS * LANES_PER_SHARD * EXECUTIONS_PER_LANE_MS;

const contentionInput = document.getElementById('contention');
const contentionValue = document.getElementById('contention-value');
const tpsOut = document.getElementById('tps');
const replayOut = document.getElementById('replay-factor');

function renderModel() {
  if (!contentionInput) return;
  const share = Number(contentionInput.value) / 100;
  const replay = 1 + share * 1.4;
  const tps = Math.round(PEAK / replay / 100) * 100;
  if (contentionValue) contentionValue.textContent = `${Math.round(share * 100)}%`;
  if (tpsOut) tpsOut.textContent = tps.toLocaleString('en-US');
  if (replayOut) replayOut.textContent = replay.toFixed(2);
}

if (contentionInput) {
  contentionInput.addEventListener('input', renderModel);
  renderModel();
}

// ---------- 3. the shard map ----------

const SHARD_NOTES = {
  '0x00': 'Shard 0x00 carries automated market makers. 41 contracts and 2,104 transactions in the current batch.',
  '0x01': 'Shard 0x01 carries payments and micropayments. The highest transaction count and the lowest gas per transaction.',
  '0x02': 'Shard 0x02 carries NFT and identity registries. 17 contracts, and the largest state write per transaction.',
  '0x03': 'Shard 0x03 carries cross-chain relays. The only shard that waits on a foreign chain before it commits.',
  '0x04': 'Shard 0x04 carries token vaults and staking. The bonds of all 1,438 validators are settled here.',
  '0x05': 'Shard 0x05 carries oracle price feeds. 240 feeds, each refreshed once per block.',
  '0x06': 'Shard 0x06 carries DAO execution. An accepted proposal runs here as a scheduled transaction.',
  '0x07': 'Shard 0x07 carries zero-knowledge verifiers. Proof checking is the heaviest single call in the network.',
};

const shardSection = document.getElementById('shards');
const shardSay = document.getElementById('shard-say');
const shardButtons = [...document.querySelectorAll('.shard')];

for (const button of shardButtons) {
  button.addEventListener('click', () => {
    for (const other of shardButtons) other.setAttribute('aria-pressed', String(other === button));
    if (shardSay) shardSay.textContent = SHARD_NOTES[button.dataset.shard] || '';
    // Operating the control swaps the field between the two palette colours.
    if (shardSection) {
      shardSection.dataset.field = shardSection.dataset.field === 'light' ? 'dark' : 'light';
    }
  });
}

// ---------- 4. the scaffold form ----------

const scaffold = document.getElementById('scaffold');
if (scaffold) {
  const langs = scaffold.querySelectorAll('[data-lang]');
  for (const button of langs) {
    button.addEventListener('click', () => {
      for (const other of langs) other.setAttribute('aria-pressed', String(other === button));
    });
  }
  scaffold.addEventListener('submit', (event) => {
    event.preventDefault();
    const note = document.getElementById('scaffold-note');
    if (note) note.hidden = false;
  });
}

require('dotenv').config({ quiet: true });
const bcrypt = require('bcryptjs');
const { get, run } = require('./dbHelpers');

async function createUser(name, email, password, role) {
  const existing = await get('SELECT id FROM users WHERE email = ?', [email]);
  if (existing) return existing.id;
  const hash = await bcrypt.hash(password, 10);
  const result = await run(
    'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
    [name, email, hash, role]
  );
  console.log(`${role} létrehozva: ${email} / ${password}`);
  return result.id;
}

async function seed() {
  await createUser('Admin', 'admin@edzoterem.hu', 'admin123', 'admin');
  const tesztId = await createUser('Teszt Elek', 'teszt@edzoterem.hu', 'teszt123', 'user');

  const berletek = [
    ['Napijegy', 2500, 1],
    ['10 alkalmas', 18000, 60],
    ['Havi bérlet', 15000, 30],
    ['Diák havi bérlet', 11000, 30],
    ['Éves bérlet', 140000, 365],
  ];
  for (const [name, price, days] of berletek) {
    await run(
      'INSERT OR IGNORE INTO berletek (name, price, duration_days) VALUES (?, ?, ?)',
      [name, price, days]
    );
  }

  const exercises = [
    ['Fekvenyomás', 'mell', 'Rúddal, fekvőpadon, a rudat a mellkasig engedd le.'],
    ['Tárogatás', 'mell', 'Kézi súlyzóval, fekvőpadon.'],
    ['Guggolás', 'láb', 'Rúddal a háton, csípőig vagy mélyebbre.'],
    ['Lábtoló gép', 'láb', 'Géppel, a térdet ne zárd be teljesen.'],
    ['Felhúzás', 'hát', 'Egyenes háttal emeld a rudat a földről.'],
    ['Húzódzkodás', 'hát', 'Saját testsúllyal, vállszélesnél szélesebb fogással.'],
    ['Vállból nyomás', 'váll', 'Ülve, kézi súlyzóval.'],
    ['Bicepsz hajlítás', 'kar', 'Kézi súlyzóval, felváltva.'],
    ['Tricepsz letolás', 'kar', 'Csigás gépen, kötéllel.'],
    ['Plank', 'has', 'Alkartámasz, egyenes test, időre.'],
  ];
  for (const [name, group, desc] of exercises) {
    await run(
      'INSERT OR IGNORE INTO exercises (name, muscle_group, description) VALUES (?, ?, ?)',
      [name, group, desc]
    );
  }

  const vanBerlete = await get('SELECT id FROM user_berletek WHERE user_id = ?', [tesztId]);
  if (!vanBerlete) {
    const havi = await get('SELECT id FROM berletek WHERE name = ?', ['Havi bérlet']);
    await run(
      `INSERT INTO user_berletek (user_id, berlet_id, start_date, end_date)
       VALUES (?, ?, date('now'), date('now', '+30 days'))`,
      [tesztId, havi.id]
    );
  }

  const vanEdzese = await get('SELECT id FROM workouts WHERE user_id = ?', [tesztId]);
  if (!vanEdzese) {
    const w = await run(
      `INSERT INTO workouts (user_id, date, title, notes) VALUES (?, date('now'), ?, ?)`,
      [tesztId, 'Mell nap', 'Jól ment, következőre +2,5 kg']
    );
    const fekve = await get('SELECT id FROM exercises WHERE name = ?', ['Fekvenyomás']);
    const taro = await get('SELECT id FROM exercises WHERE name = ?', ['Tárogatás']);
    const sql = 'INSERT INTO workout_exercises (workout_id, exercise_id, sets, reps, weight) VALUES (?, ?, ?, ?, ?)';
    await run(sql, [w.id, fekve.id, 4, 8, 60]);
    await run(sql, [w.id, taro.id, 3, 12, 14]);
  }

  console.log('Seed adatok feltöltve');
}

if (require.main === module) {
  seed()
    .then(() => process.exit(0))
    .catch((err) => { console.error(err); process.exit(1); });
}

module.exports = seed;
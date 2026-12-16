// Team shown in "Our founder, team & astrologers". Edit here; it is re-synced on every server start.
// [name, role, photo URL (optional, files in server/media/team/)]
const team = [
  ['Inder Arora', 'Chief Executive Officer (CEO)', '/media/team/inder-arora.jpg'],
  ['Founder', 'Founder, Jeevan Niti'],
  ['Anurodh Shakya', 'Chief Operating Officer (COO)', '/media/team/anurodh-shakya.jpg'],
  ['Acharya Mahesh Joshi', 'Vedic astrologer'],
  ['Acharya Dhanush Mishra', 'Vedic astrologer'],
  ['Manish Mishra', 'Vedic astrologer'],
  ['Support team', 'Customer care'],
];

function syncTeam(db) {
  const ins = db.prepare('INSERT INTO team (name,role,photo,sort) VALUES (?,?,?,?)');
  db.transaction(() => {
    db.exec('DELETE FROM team');
    team.forEach((t, i) => ins.run(t[0], t[1], t[2] || null, i));
  })();
}

module.exports = { team, syncTeam };

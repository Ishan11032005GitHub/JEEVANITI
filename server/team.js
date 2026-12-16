// Team shown in "Our founder, team & astrologers". Edit here; it is re-synced on every server start.
// [name, role, photo URL (optional, files in server/media/team/)]
const team = [
  ['Inder Arora', 'Chief Executive Officer (CEO)', '/media/team/inder-arora.jpg'],
  ['Founder', 'Founder, Jeevan Niti'],
  ['Anurodh Shakya', 'Chief Operating Officer (COO)', '/media/team/anurodh-shakya.jpg'],
  ['Acharya Mahesh Joshi', 'Vedic astrologer', '/media/astrologers/acharya-mahesh-joshi.jpg'],
  ['Acharya Dhanush Mishra', 'Vedic astrologer', '/media/astrologers/acharya-dhanush-mishra.jpg'],
  ['Manish Mishra', 'Vedic astrologer', '/media/astrologers/manish-mishra.jpg'],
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

// Entirely fictional. Never derive a record from contact lists or production students.
const firstNames = [
  "Anaya", "Aditya", "Aarohi", "Aarav", "Aisha", "Arjun", "Anjali", "Akash",
  "Bhoomi", "Bharat", "Charu", "Dev", "Diya", "Darshan", "Esha", "Farhan",
  "Gayatri", "Gaurav", "Harini", "Harsh", "Ishita", "Ishan", "Janhavi", "Jatin",
  "Kavya", "Kunal", "Lakshmi", "Manav", "Meera", "Nikhil", "Neha", "Omkar",
  "Pallavi", "Pranav", "Ritika", "Rahul", "Sakshi", "Siddharth", "Tanvi", "Yash",
];
const surnames = [
  "Kadam", "Shah", "Kaur", "Verma", "Joshi", "Bose", "Patil", "Menon",
  "Gupta", "Reddy", "Singh", "Rao", "Nair", "Kulkarni", "Khan", "Das",
  "Chatterjee", "Bhat", "Deshmukh", "Sharma", "Yadav", "Ghosh", "Mehta", "Iyer", "Gowda",
];
const cities = [
  ["Pune", "Maharashtra"], ["Bengaluru", "Karnataka"], ["Ahmedabad", "Gujarat"],
  ["Indore", "Madhya Pradesh"], ["Chennai", "Tamil Nadu"], ["Kochi", "Kerala"],
  ["Nagpur", "Maharashtra"], ["Jaipur", "Rajasthan"], ["Lucknow", "Uttar Pradesh"],
  ["Hyderabad", "Telangana"], ["Kolkata", "West Bengal"], ["Guwahati", "Assam"],
];
const branches = [
  ["Computer Engineering", "Java", "SQL", "React"],
  ["Information Technology", "Python", "Linux", "AWS"],
  ["Electronics and Telecommunication", "Embedded C", "IoT", "MATLAB"],
  ["Mechanical Engineering", "CAD", "SolidWorks", "Python"],
  ["Civil Engineering", "AutoCAD", "Revit", "Excel"],
];
const recruiters = [
  ["Sahyadri Codeworks", "Software Engineer", 850000],
  ["Konkan Cloud Labs", "Cloud Associate", 720000],
  ["Deccan Data Systems", "Data Analyst", 640000],
  ["Kaveri Digital", "Full Stack Developer", 1200000],
  ["Nilgiri Networks", "Network Engineer", 550000],
  ["Vindhya Automation", "Embedded Engineer", 680000],
  ["Sahyadri Mobility", "Design Engineer", 610000],
  ["Malabar Precision", "Graduate Engineer", 450000],
  ["Aravali Infrastructure", "Site Engineer", 480000],
  ["Narmada Structures", "Project Associate", 530000],
  ["Coromandel Consulting", "Business Analyst", 900000],
  ["Satpura Technologies", "Engineering Trainee", 380000],
];

function sampleCohort(year, size = 10000) {
  let seed = 202612;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const pick = options => options[Math.floor(random() * options.length)];
  return Array.from({ length: size }, (_, index) => {
    const n = (index * 773 + 107) % 1000;
    const branchIndex = pick([0, 0, 0, 1, 1, 2, 2, 3, 3, 4]);
    const [branch, ...skills] = branches[branchIndex];
    const [city, state] = pick(cities);
    // Keep the original 1,000 records byte-for-byte reproducible. Rotate later
    // batches so every campus has students from all four graduation years.
    const batch = index < 1000 ? Math.floor(index / 250) : index % 4;
    const block = Math.floor(index / 1000);
    const middle = block ? " " + "AKMPRSTVN"[(block - 1 + n) % 9] + "." : "";
    const cgpa = Number((5.1 + (random() + random()) * 2.43).toFixed(2));
    const backlogs = random() > Math.min(0.96, 0.68 + (cgpa - 6) / 10) ? pick([1, 1, 2, 3]) : 0;
    const chance = [0.77, 0.83, 0.87, 0.53][batch] + (cgpa - 7.5) * 0.11 - backlogs * 0.12;
    const pool = [[0,1,2,3], [0,1,2,3], [4,5], [6,7], [8,9]][branchIndex];
    const offers = [];
    if (random() < chance) {
      offers.push(pick(pool));
      if (random() < 0.16) offers.push(pick([10, 11]));
    }
    return {
      serial: String(index + 1).padStart(4, "0"),
      firstName: firstNames[n % 40] + middle, lastName: surnames[Math.floor(n / 40)],
      city, state, branch, skills, section: pick(["A", "B"]),
      graduationYear: year - 3 + batch, cgpa, backlogs, offers,
    };
  });
}

module.exports = { sampleCohort, branches, recruiters };

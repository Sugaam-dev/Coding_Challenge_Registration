export interface BranchOption {
  value: string;
  label: string;
  group: string;
}

export const BRANCH_OPTIONS: BranchOption[] = [
  // Computer Science, AI & Software
  { value: "Computer Science and Engineering (CSE)", label: "Computer Science and Engineering (CSE)", group: "Computer Science & IT" },
  { value: "Information Technology (IT)", label: "Information Technology (IT)", group: "Computer Science & IT" },
  { value: "Artificial Intelligence & Machine Learning (AI & ML)", label: "Artificial Intelligence & Machine Learning (AI & ML)", group: "Computer Science & IT" },
  { value: "Data Science & Engineering", label: "Data Science & Engineering", group: "Computer Science & IT" },
  { value: "Computer Science & Business Systems (CSBS)", label: "Computer Science & Business Systems (CSBS)", group: "Computer Science & IT" },
  { value: "Cyber Security", label: "Cyber Security", group: "Computer Science & IT" },
  { value: "Software Engineering", label: "Software Engineering", group: "Computer Science & IT" },
  { value: "Cloud Computing & DevOps", label: "Cloud Computing & DevOps", group: "Computer Science & IT" },
  { value: "Internet of Things (IoT)", label: "Internet of Things (IoT)", group: "Computer Science & IT" },
  { value: "Computer Applications (BCA / MCA)", label: "Computer Applications (BCA / MCA)", group: "Computer Science & IT" },
  { value: "Computer Science (B.Sc / M.Sc)", label: "Computer Science (B.Sc / M.Sc)", group: "Computer Science & IT" },
  { value: "Mathematics & Computing", label: "Mathematics & Computing", group: "Computer Science & IT" },

  // Electronics & Electrical
  { value: "Electronics & Communication Engineering (ECE)", label: "Electronics & Communication Engineering (ECE)", group: "Electronics & Electrical" },
  { value: "Electrical & Electronics Engineering (EEE)", label: "Electrical & Electronics Engineering (EEE)", group: "Electronics & Electrical" },
  { value: "Electrical Engineering (EE)", label: "Electrical Engineering (EE)", group: "Electronics & Electrical" },
  { value: "Electronics & Instrumentation Engineering (EIE)", label: "Electronics & Instrumentation Engineering (EIE)", group: "Electronics & Electrical" },
  { value: "VLSI & Embedded Systems", label: "VLSI & Embedded Systems", group: "Electronics & Electrical" },

  // Core & Interdisciplinary Engineering
  { value: "Mechanical Engineering (ME)", label: "Mechanical Engineering (ME)", group: "Core & Interdisciplinary" },
  { value: "Civil Engineering (CE)", label: "Civil Engineering (CE)", group: "Core & Interdisciplinary" },
  { value: "Chemical Engineering", label: "Chemical Engineering", group: "Core & Interdisciplinary" },
  { value: "Biotechnology / Bioinformatics", label: "Biotechnology / Bioinformatics", group: "Core & Interdisciplinary" },
  { value: "Aerospace Engineering", label: "Aerospace Engineering", group: "Core & Interdisciplinary" },
  { value: "Mechatronics & Robotics", label: "Mechatronics & Robotics", group: "Core & Interdisciplinary" },
  { value: "Automobile Engineering", label: "Automobile Engineering", group: "Core & Interdisciplinary" },
  { value: "Industrial & Production Engineering", label: "Industrial & Production Engineering", group: "Core & Interdisciplinary" },

  // Design, Science & Management
  { value: "Design / UI-UX / Product Design", label: "Design / UI-UX / Product Design", group: "Design & Management" },
  { value: "Information Systems / MIS", label: "Information Systems / MIS", group: "Design & Management" },
  { value: "Business Administration / Management (BBA / MBA)", label: "Business Administration / Management (BBA / MBA)", group: "Design & Management" },
  { value: "Commerce / FinTech", label: "Commerce / FinTech", group: "Design & Management" },
];

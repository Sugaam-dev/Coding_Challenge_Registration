export interface DegreeOption {
  value: string;
  label: string;
  group: string;
}

export const DEGREE_OPTIONS: DegreeOption[] = [
  // Undergraduate Engineering & Technology
  { value: "B.Tech (Bachelor of Technology)", label: "B.Tech (Bachelor of Technology)", group: "Undergraduate — Engineering & Tech" },
  { value: "B.E. (Bachelor of Engineering)", label: "B.E. (Bachelor of Engineering)", group: "Undergraduate — Engineering & Tech" },
  { value: "B.Tech + M.Tech (Dual / Integrated)", label: "B.Tech + M.Tech (Dual / Integrated)", group: "Undergraduate — Engineering & Tech" },
  { value: "Diploma / Polytechnic in Engineering", label: "Diploma / Polytechnic in Engineering", group: "Undergraduate — Engineering & Tech" },
  { value: "B.Voc (Bachelor of Vocation)", label: "B.Voc (Bachelor of Vocation)", group: "Undergraduate — Engineering & Tech" },

  // Undergraduate Computing, Science & Design
  { value: "BCA (Bachelor of Computer Applications)", label: "BCA (Bachelor of Computer Applications)", group: "Undergraduate — Computing, Science & Design" },
  { value: "B.Sc (Bachelor of Science)", label: "B.Sc (Bachelor of Science)", group: "Undergraduate — Computing, Science & Design" },
  { value: "B.Sc (Hons) / BS (4-Year)", label: "B.Sc (Hons) / BS (4-Year)", group: "Undergraduate — Computing, Science & Design" },
  { value: "B.Des (Bachelor of Design)", label: "B.Des (Bachelor of Design)", group: "Undergraduate — Computing, Science & Design" },
  { value: "B.Arch (Bachelor of Architecture)", label: "B.Arch (Bachelor of Architecture)", group: "Undergraduate — Computing, Science & Design" },
  { value: "BBA (Bachelor of Business Administration)", label: "BBA (Bachelor of Business Administration)", group: "Undergraduate — Computing, Science & Design" },
  { value: "B.Com (Bachelor of Commerce)", label: "B.Com (Bachelor of Commerce)", group: "Undergraduate — Computing, Science & Design" },
  { value: "B.A. (Bachelor of Arts)", label: "B.A. (Bachelor of Arts)", group: "Undergraduate — Computing, Science & Design" },

  // Postgraduate & Doctoral
  { value: "MCA (Master of Computer Applications)", label: "MCA (Master of Computer Applications)", group: "Postgraduate & Research" },
  { value: "M.Tech (Master of Technology)", label: "M.Tech (Master of Technology)", group: "Postgraduate & Research" },
  { value: "M.E. (Master of Engineering)", label: "M.E. (Master of Engineering)", group: "Postgraduate & Research" },
  { value: "M.Sc (Master of Science)", label: "M.Sc (Master of Science)", group: "Postgraduate & Research" },
  { value: "M.Des (Master of Design)", label: "M.Des (Master of Design)", group: "Postgraduate & Research" },
  { value: "MBA / PGDM", label: "MBA / PGDM", group: "Postgraduate & Research" },
  { value: "M.Com / M.A.", label: "M.Com / M.A.", group: "Postgraduate & Research" },
  { value: "Ph.D. / Doctoral Research", label: "Ph.D. / Doctoral Research", group: "Postgraduate & Research" },
];

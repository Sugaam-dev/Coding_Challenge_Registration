declare module "indian-colleges" {
  export interface IndianCollegeRecord {
    university: string;
    college: string;
    college_type: string;
    state: string;
    district: string;
  }

  export function getAllColleges(): Promise<string[]>;
  export function getCollegesByState(state: string): Promise<IndianCollegeRecord[]>;
  export function getCollegesByDistrict(district: string): Promise<IndianCollegeRecord[]>;
  export function getCollegesByStateAndDistrict(state: string, district: string): Promise<IndianCollegeRecord[]>;
  export function getAllUniversities(): Promise<string[]>;
  export function getAllCollegesAndUniversities(): Promise<string[]>;
}

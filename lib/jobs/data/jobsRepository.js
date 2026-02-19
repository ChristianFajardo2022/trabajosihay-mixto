import {
  createJob,
  updateJob,
  deleteJob,
  getJobBySlug,
  listJobs,
  createFormApplication,
} from "@/lib/firestore/jobs";

export const jobsRepository = {
  list: listJobs,
  getBySlug: getJobBySlug,
  create: createJob,
  update: updateJob,
  remove: deleteJob,
  createFormApplication,
};


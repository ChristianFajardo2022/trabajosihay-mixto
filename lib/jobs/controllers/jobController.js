import { jobsRepository } from "@/lib/jobs/data/jobsRepository";
import {
  JOB_CREATION_TYPES,
  buildIaJobPayload,
  buildFormJobPayload,
  validateIaPayload,
  validateFormPayload,
  buildFormApplicationPayload,
} from "@/lib/jobs/services/jobService";

export { JOB_CREATION_TYPES };

export async function createIaJobController({ employer, formState }) {
  const data = buildIaJobPayload(formState);
  validateIaPayload(data);
  return jobsRepository.create({ employer, data });
}

export async function createFormJobController({ employer, formState }) {
  const data = buildFormJobPayload(formState);
  validateFormPayload(data);
  return jobsRepository.create({ employer, data });
}

export async function updateJobController(jobId, partialData) {
  return jobsRepository.update(jobId, partialData);
}

export async function deleteJobController(jobId) {
  return jobsRepository.remove(jobId);
}

export async function submitFormJobApplicationController(input) {
  const payload = buildFormApplicationPayload(input);
  return jobsRepository.createFormApplication(payload);
}


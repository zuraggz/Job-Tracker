"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "../auth/auth";
import connectDB from "../db";
import { Board, Column, JobApplication } from "../models";

interface JobApplicationFields {
  company: string;
  position: string;
  location?: string;
  notes?: string;
  salary?: string;
  jobUrl?: string;
  tags?: string[];
  description?: string;
}

interface JobApplicationData extends JobApplicationFields {
  columnId: string;
  boardId: string;
}

// Jobs in a column are ordered 0, 100, 200, ...
const ORDER_GAP = 100;

export async function createJobApplication(data: JobApplicationData) {
  const session = await getSession();

  if (!session?.user) {
    return { error: "Unauthorized" };
  }

  await connectDB();

  const {
    company,
    position,
    location,
    notes,
    salary,
    jobUrl,
    columnId,
    boardId,
    tags,
    description,
  } = data;

  if (!company || !position || !columnId || !boardId) {
    return { error: "Missing required fields" };
  }

  // Verify board ownership
  const board = await Board.findOne({
    _id: boardId,
    userId: session.user.id,
  });

  if (!board) {
    return { error: "Board not found" };
  }

  // Verify column belongs to board
  const column = await Column.findOne({
    _id: columnId,
    boardId: board._id,
  });

  if (!column) {
    return { error: "Column not found" };
  }

  const lastJob = (await JobApplication.findOne({ columnId: column._id })
    .sort({ order: -1 })
    .select("order")
    .lean()) as { order: number } | null;

  const jobApplication = await JobApplication.create({
    company,
    position,
    location,
    notes,
    salary,
    jobUrl,
    columnId: column._id,
    boardId: board._id,
    userId: session.user.id,
    tags: tags || [],
    description,
    status: "applied",
    order: lastJob ? lastJob.order + ORDER_GAP : 0,
  });

  await Column.findByIdAndUpdate(column._id, {
    $push: { jobApplications: jobApplication._id },
  });

  revalidatePath("/dashboard");

  return { data: JSON.parse(JSON.stringify(jobApplication)) };
}

export async function updateJobApplication(
  id: string,
  updates: Partial<JobApplicationFields> & {
    columnId?: string;
    order?: number; // position in the column, starting at 0
  }
) {
  const session = await getSession();

  if (!session?.user) {
    return { error: "Unauthorized" };
  }

  await connectDB();

  const jobApplication = await JobApplication.findOne({
    _id: id,
    userId: session.user.id,
  });

  if (!jobApplication) {
    return { error: "Job application not found" };
  }

  // Only copy fields the user may edit, so userId or boardId can't be changed
  const { company, position, location, notes, salary, jobUrl, tags, description } =
    updates;

  if (company === "" || position === "") {
    return { error: "Missing required fields" };
  }

  const fields = {
    company,
    position,
    location,
    notes,
    salary,
    jobUrl,
    tags,
    description,
  };

  for (const [key, value] of Object.entries(fields)) {
    if (value !== undefined) {
      jobApplication.set(key, value);
    }
  }

  await jobApplication.save();

  if (updates.columnId !== undefined || updates.order !== undefined) {
    const oldColumnId = jobApplication.columnId;

    // Verify the target column is on the same board
    const targetColumn = await Column.findOne({
      _id: updates.columnId ?? oldColumnId,
      boardId: jobApplication.boardId,
    });

    if (!targetColumn) {
      return { error: "Column not found" };
    }

    // Put the job at its new position, then renumber the column
    const otherJobs = await JobApplication.find({
      columnId: targetColumn._id,
      _id: { $ne: jobApplication._id },
    })
      .sort({ order: 1 })
      .select("_id")
      .lean();

    const jobIds = otherJobs.map((job) => job._id);
    jobIds.splice(updates.order ?? jobIds.length, 0, jobApplication._id);

    await JobApplication.bulkWrite(
      jobIds.map((jobId, index) => ({
        updateOne: {
          filter: { _id: jobId },
          update: {
            $set: { columnId: targetColumn._id, order: index * ORDER_GAP },
          },
        },
      }))
    );

    if (!targetColumn._id.equals(oldColumnId)) {
      await Column.findByIdAndUpdate(oldColumnId, {
        $pull: { jobApplications: jobApplication._id },
      });
      await Column.findByIdAndUpdate(targetColumn._id, {
        $addToSet: { jobApplications: jobApplication._id },
      });
    }
  }

  const updated = await JobApplication.findById(jobApplication._id);

  revalidatePath("/dashboard");

  return { data: JSON.parse(JSON.stringify(updated)) };
}

export async function deleteJobApplication(id: string) {
  const session = await getSession();

  if (!session?.user) {
    return { error: "Unauthorized" };
  }

  await connectDB();

  const jobApplication = await JobApplication.findOneAndDelete({
    _id: id,
    userId: session.user.id,
  });

  if (!jobApplication) {
    return { error: "Job application not found" };
  }

  await Column.findByIdAndUpdate(jobApplication.columnId, {
    $pull: { jobApplications: jobApplication._id },
  });

  revalidatePath("/dashboard");

  return { success: true };
}

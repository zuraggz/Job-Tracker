import mongoose from "mongoose";
import connectDB from "./db";
import { Board, Column } from "./models";

const DEFAULT_COLUMNS = [
  { name: "Wish List", order: 0 },
  { name: "Applied", order: 1 },
  { name: "Interviewing", order: 2 },
  { name: "Offer", order: 3 },
  { name: "Rejected", order: 4 },
];

export async function initializeUserBoard(userId: string) {
  await connectDB();

  // Check if board already exists
  const existingBoard = await Board.findOne({ userId, name: "Job Hunt" });

  if (existingBoard) {
    return existingBoard;
  }

  // Create the columns first, so the board is never saved without them
  const boardId = new mongoose.Types.ObjectId();
  const columns = await Column.insertMany(
    DEFAULT_COLUMNS.map((col) => ({ ...col, boardId, jobApplications: [] }))
  );

  try {
    return await Board.create({
      _id: boardId,
      name: "Job Hunt",
      userId,
      columns: columns.map((col) => col._id),
    });
  } catch (err) {
    // Another request created the board first: remove our columns and use theirs
    await Column.deleteMany({ boardId });
    const board = await Board.findOne({ userId, name: "Job Hunt" });
    if (board) return board;
    throw err;
  }
}

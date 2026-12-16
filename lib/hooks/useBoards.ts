"use client";

import { useState } from "react";
import { Board, Column } from "../models/models.types";
import { updateJobApplication } from "../actions/job-applications";

export function useBoard(board: Board) {
  const [columns, setColumns] = useState<Column[]>(board.columns);
  const [lastBoard, setLastBoard] = useState(board);

  // When the server sends a fresh board, show that instead of our local copy
  if (board !== lastBoard) {
    setLastBoard(board);
    setColumns(board.columns);
  }

  async function moveJob(
    jobApplicationId: string,
    newColumnId: string,
    newOrder: number
  ) {
    const job = columns
      .flatMap((col) => col.jobApplications)
      .find((j) => j._id === jobApplicationId);

    if (!job) return;

    // Move the card right away, without waiting for the server
    const previousColumns = columns;
    setColumns(
      columns.map((col) => {
        const jobs = col.jobApplications
          .filter((j) => j._id !== jobApplicationId)
          .sort((a, b) => a.order - b.order);

        if (col._id === newColumnId) {
          jobs.splice(newOrder, 0, { ...job, columnId: newColumnId });
        }

        return {
          ...col,
          jobApplications: jobs.map((j, index) => ({
            ...j,
            order: index * 100,
          })),
        };
      })
    );

    try {
      const result = await updateJobApplication(jobApplicationId, {
        columnId: newColumnId,
        order: newOrder,
      });

      if (result.error) throw new Error(result.error);
    } catch (err) {
      console.error("Failed to move job application: ", err);
      setColumns(previousColumns); // put the card back
    }
  }

  return { columns, moveJob };
}

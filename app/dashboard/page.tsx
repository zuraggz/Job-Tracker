import { getSession } from "@/lib/auth/auth";
import connectDB from "@/lib/db";
import { initializeUserBoard } from "@/lib/init-user-board";
import { Board } from "@/lib/models";
import { Board as BoardData } from "@/lib/models/models.types";
import { redirect } from "next/navigation";
import KanbanBoard from "@/components/kanban-board";
import { Suspense } from "react";

async function getBoard(userId: string): Promise<BoardData> {
  await connectDB();

  // Creates the board if the account doesn't have one yet
  const { _id } = await initializeUserBoard(userId);

  const board = await Board.findById(_id).populate({
    path: "columns",
    populate: {
      path: "jobApplications",
    },
  });

  return JSON.parse(JSON.stringify(board));
}

async function DashboardPage() {
  const session = await getSession();

  if (!session?.user) {
    redirect("/sign-in");
  }

  const board = await getBoard(session.user.id);

  return (
    <div className="min-h-screen bg-white">
      <div className="container mx-auto p-6">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-black">Job Hunt</h1>
          <p className="text-gray-600">Track your job applications</p>
        </div>
        <KanbanBoard board={board} />
      </div>
    </div>
  );
}

export default function Dashboard() {
  return (
    <Suspense fallback={<p className="p-6 text-gray-600">Loading...</p>}>
      <DashboardPage />
    </Suspense>
  );
}

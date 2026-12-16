// A minimal MongoDB server for connection tests: every collection is empty
import net, { type AddressInfo } from "node:net";
import { BSON } from "mongodb";

const OP_REPLY = 1;
const OP_QUERY = 2004; // only used for the first handshake
const OP_MSG = 2013;

function answer(command: Record<string, unknown>) {
  if ("hello" in command || "ismaster" in command || "isMaster" in command) {
    return {
      ok: 1,
      helloOk: true,
      isWritablePrimary: true,
      ismaster: true,
      minWireVersion: 0,
      maxWireVersion: 25,
      maxBsonObjectSize: 16777216,
      maxMessageSizeBytes: 48000000,
      maxWriteBatchSize: 100000,
    };
  }
  if ("aggregate" in command || "find" in command) {
    const collection = command.aggregate ?? command.find;
    return {
      ok: 1,
      cursor: { id: BSON.Long.ZERO, ns: `test.${collection}`, firstBatch: [] },
    };
  }
  return { ok: 1 };
}

function reply(message: Buffer) {
  const requestId = message.readInt32LE(4);
  const opCode = message.readInt32LE(12);

  // Skip the parts before the command: flags, then the collection name and
  // two numbers (OP_QUERY) or the section type (OP_MSG)
  const start = opCode === OP_QUERY ? message.indexOf(0, 20) + 9 : 21;
  const length = message.readInt32LE(start);
  const command = BSON.deserialize(message.subarray(start, start + length));

  const body = BSON.serialize(answer(command));
  const prefix = Buffer.alloc(opCode === OP_QUERY ? 20 : 5);
  if (opCode === OP_QUERY) prefix.writeInt32LE(1, 16); // one document

  const header = Buffer.alloc(16);
  header.writeInt32LE(16 + prefix.length + body.length, 0);
  header.writeInt32LE(requestId, 8);
  header.writeInt32LE(opCode === OP_QUERY ? OP_REPLY : OP_MSG, 12);
  return Buffer.concat([header, prefix, body]);
}

export async function startFakeMongo(port: number) {
  const sockets = new Set<net.Socket>();
  const server = net.createServer((socket) => {
    sockets.add(socket);
    let data = Buffer.alloc(0);
    socket.on("error", () => {});
    socket.on("data", (chunk) => {
      data = Buffer.concat([data, chunk]);
      while (data.length >= 4 && data.length >= data.readInt32LE(0)) {
        const length = data.readInt32LE(0);
        socket.write(reply(data.subarray(0, length)));
        data = data.subarray(length);
      }
    });
  });
  await new Promise<void>((resolve) =>
    server.listen(port, "127.0.0.1", resolve)
  );

  return {
    port: (server.address() as AddressInfo).port,
    stop: async () => {
      sockets.forEach((socket) => socket.destroy());
      await new Promise((resolve) => server.close(resolve));
    },
  };
}

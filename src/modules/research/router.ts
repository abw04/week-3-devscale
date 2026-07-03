import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { ResearchRequestSchema } from "./schema.js";
import { aiResearchQueue } from "../../utils/queue.js";
import { prisma } from "../../utils/prisma.js"

export const researchRouter = new Hono().get("/", async (c) => {
  const researchs = await prisma.research.findMany();
  return c.json(researchs)
})

.post(
  "/",
  zValidator("json", ResearchRequestSchema),
  async (c) => {
    const body = c.req.valid("json")   
    const {university, major, career,additionalInfo} = body

    const newResearch = await prisma.research.create({
      data: {
        university,
        major, 
        career,
        additionalInfo
      }
    })

    await aiResearchQueue.add("research", body)

    return c.json({ message: "Research on Queue", researchId: newResearch.id});
  },
);

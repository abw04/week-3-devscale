import { Worker } from "bullmq";
import { AIRESEARCH_QUEUE_NAME, connection } from "./utils/queue-config.js";
import { generateScore } from "./modules/research/services.js";
import "dotenv/config"
import { prisma } from "./utils/prisma.js";
import { getCareerPrompt, getEducationPrompt, getMarketPrompt, getSynthPrompt  } from "./modules/research/prompts.js";
import { mkdir } from "fs/promises";
import {mdToPdf} from "md-to-pdf"
import { writeFile } from "fs/promises";

export const worker = new Worker(
  AIRESEARCH_QUEUE_NAME,
  async (job) => {
    const context = `
    University: ${job.data.university}
    Major: ${job.data.major}
    Career: ${job.data.career}
    Additional Info: ${job.data.additionalInfo}
    `;

    const currentDate = new Date().toISOString()
    const prompts =[getCareerPrompt(currentDate), getEducationPrompt(currentDate), getMarketPrompt(currentDate)]

    let Verdicts =""

    for (const prompt of prompts) {
      console.log("generating for", prompt.slice(0,100))
      const response = await generateScore(context,prompt)
      Verdicts += response + "\n\n"   }

    console.log("report on progress!")

    const synthesis = await generateScore(Verdicts, getSynthPrompt(currentDate))
    Verdicts += synthesis

    await mkdir("reports", {recursive:true})

    const filePath = `reports/${job.id}.md`
    await writeFile(filePath, Verdicts, "utf-8",)
    // await mdToPdf ({content:finalVerdicts}, {dest:filePath})
    console.log("report is done!")


    // const response = await generateScore(context);
    // console.log(response);
    // console.log("job completed")

    // await prisma.research.update({
    //   where: {
    //     id: job.data.id,
    //   },
    //   data: {
    //     isDone:true
    //   }
    // })
  },
  {
    connection,
  },
);

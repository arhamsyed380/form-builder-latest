import { z } from "zod";

export const fieldSchema = z.object({
  id: z.number(),
  type: z.enum(["text", "email", "number", "select", "checkbox", "signature", "file" ,"radio" , "password", "date" , "time" , "money"]),
  label: z.string().min(1, "Label is required"),
  placeholder: z.string().optional(),
  required: z.boolean(),
  options: z.array(z.string()).optional(),
});
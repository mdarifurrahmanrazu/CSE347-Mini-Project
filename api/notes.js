import supabase from "./db-client.js";
import { hosted } from "../hosting/adapter.js";
export const config = { api: { bodyParser: false } };
export default function handler(req, res) {
  return hosted(supabase)(req, res);
}

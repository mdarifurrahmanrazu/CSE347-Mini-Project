import supabase from "./db-client.js";
import { hosted } from "../hosting/adapter.js";
export default function handler(req, res) {
  return hosted(supabase)(req, res);
}

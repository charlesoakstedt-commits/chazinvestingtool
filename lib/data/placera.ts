import type { NewsItem } from "@/lib/providers/types";
import { scoreSentiment } from "./sentiment";

// Placera's RSS is no longer active — Di.se (Dagens Industri) is the live
// Swedish financial news source. The function name is kept for compatibility.
const DI_RSS = "https://www.di.se/rss/";

function extractTag(xml: string, tag: string): string {
  // Match CDATA or plain text content
  const cdata = xml.match(new RegExp(`<${tag}[^>]*><!\\[CDATA\\[([\\s\\S]*?)\\]\\]><\\/${tag}>`, "i"));
  if (cdata) return cdata[1].trim();
  const plain = xml.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i"));
  return plain ? plain[1].replace(/<[^>]+>/g, "").trim() : "";
}

function parseItems(xml: string): NewsItem[] {
  const itemBlocks = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) ?? [];
  const items: NewsItem[] = [];

  for (const block of itemBlocks) {
    const title = extractTag(block, "title");
    const description = extractTag(block, "description");
    const linkMatch = block.match(/<link>([^<]+)<\/link>/i) || block.match(/<link[^>]*>([^<]+)/i);
    const link = linkMatch ? linkMatch[1].trim() : "";
    const pubDate = extractTag(block, "pubDate");

    if (!title || !link) continue;

    items.push({
      id: `di-${Buffer.from(link).toString("base64url")}`,
      headline: title,
      summary: description.slice(0, 300),
      source: "Di.se",
      url: link,
      sentiment: scoreSentiment(title, description),
      publishedAt: pubDate ? new Date(pubDate) : new Date(),
    });
  }

  return items;
}

export async function getPlaceraNews(limit = 10): Promise<NewsItem[]> {
  try {
    const res = await fetch(DI_RSS, {
      headers: {
        "User-Agent": "Mozilla/5.0",
        "Accept": "application/rss+xml, application/xml, text/xml, */*",
      },
      next: { revalidate: 300 },
    });
    if (!res.ok) return [];
    const xml = await res.text();
    return parseItems(xml).slice(0, limit);
  } catch {
    return [];
  }
}

import { GoogleGenAI } from "@google/genai";
import { Team, Match, MatchEvent } from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

const FALLBACK_ADVICE = [
  "Focus on maintaining possession and tiring them out.",
  "Look for the counter-attack opportunities against this high line.",
  "Keep the defensive shape tight and wait for a mistake.",
  "Press high up the pitch to force errors in their build-up.",
  "Play wide and stretch their defense to create gaps.",
  "Control the midfield battle to dictate the pace of the game.",
  "Watch out for their fast wingers, keep our full-backs deep.",
  "Be patient in possession and don't force the final pass.",
  "Attack the wings, their wide areas look vulnerable.",
  "Keep it simple in the first 15 minutes to settle the nerves."
];

const getFallbackReport = (home: Team, away: Team, match: Match) => {
    const scoreDiff = match.homeScore - match.awayScore;
    let headline = "";
    let content = "";
    const homeName = home.shortName || home.name;
    const awayName = away.shortName || away.name;

    if (scoreDiff > 0) {
        const adjs = ["Solid", "Dominant", "Crucial", "Hard-fought", "Impressive"];
        const adj = adjs[Math.floor(Math.random() * adjs.length)];
        
        if (scoreDiff >= 3) headline = `${homeName} Crush ${awayName}`;
        else if (match.homeScore > 3) headline = `Goal Fest for ${homeName}`;
        else headline = `${homeName} Victory!`;
        
        content = `${home.name} secured a ${adj.toLowerCase()} ${match.homeScore}-${match.awayScore} win against ${away.name}. The home fans went home happy after a strong performance.`;
    } else if (scoreDiff < 0) {
        if (scoreDiff <= -3) headline = `${awayName} Run Riot`;
        else headline = `${awayName} Take The Points`;
        
        content = `${away.name} snatched a ${match.homeScore}-${match.awayScore} victory at ${home.stadium}. A disappointing day for the hosts who couldn't find their rhythm.`;
    } else {
        if (match.homeScore === 0) headline = "Stalemate";
        else if (match.homeScore > 2) headline = "Thriller Ends Level";
        else headline = "Honours Even";
        
        content = `It ended in a draw as ${home.name} and ${away.name} finished ${match.homeScore}-${match.awayScore}. Both sides had chances but ultimately had to settle for a point apiece.`;
    }

    return { headline, content };
};

export const generatePostMatchReport = async (
  homeTeam: Team,
  awayTeam: Team,
  match: Match
): Promise<{ headline: string; content: string }> => {
  // If no key or if we want to save quota, we use fallback immediately
  if (!process.env.API_KEY) {
    return getFallbackReport(homeTeam, awayTeam, match);
  }

  try {
    const prompt = `
      Write a short, dramatic post-match press report (max 2 sentences for content) for a football match.
      Home Team: ${homeTeam.name}
      Away Team: ${awayTeam.name}
      Score: ${match.homeScore} - ${match.awayScore}
      Key Events: ${match.events.filter(e => e.type === 'GOAL').map(e => `${e.description} at ${e.minute}'`).join(', ')}
      
      Return JSON format: { "headline": "Short punchy headline", "content": "Analysis of the match." }
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json'
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");
    
    return JSON.parse(text);
  } catch (error) {
    // Silently handle the error (Quota exceeded or Network) and return valid fallback data
    // This prevents the app from crashing or showing error logs to the user
    return getFallbackReport(homeTeam, awayTeam, match);
  }
};

export const generateAssistantAdvice = async (
  team: Team,
  nextOpponent: Team
): Promise<string> => {
  if (!process.env.API_KEY) return FALLBACK_ADVICE[Math.floor(Math.random() * FALLBACK_ADVICE.length)];

  try {
    const prompt = `
      You are an assistant football manager. Give me 1 sentence of tactical advice for our upcoming match.
      Our Team: ${team.name}
      Opponent: ${nextOpponent.name}
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    return response.text || FALLBACK_ADVICE[Math.floor(Math.random() * FALLBACK_ADVICE.length)];
  } catch (e) {
    return FALLBACK_ADVICE[Math.floor(Math.random() * FALLBACK_ADVICE.length)];
  }
};
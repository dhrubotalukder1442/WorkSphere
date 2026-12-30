async function generateTaskHelper(req, res) {
  try {
    const { title } = req.body;
    if (!title) return res.status(400).json({ error: 'Task title is required.' });

    const response = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': process.env.GEMINI_API_KEY,
        },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: `For an employee task titled "${title}", return ONLY valid JSON with keys "description" (1-2 short clear sentences) and "priority" ("Low", "Medium", or "High"). No markdown.`,
            }],
          }],
        }),
      }
    );

    const data = await response.json();
    
    const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const clean = raw.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(clean);

    res.json({
      description: parsed.description || '',
      priority: ['Low', 'Medium', 'High'].includes(parsed.priority) ? parsed.priority : 'Medium',
    });
  } catch (error) {
    res.status(500).json({ error: 'AI failed to generate task details.' });
  }
}

module.exports = { generateTaskHelper };
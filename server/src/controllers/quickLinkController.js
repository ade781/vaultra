const prisma = require('../prisma');

const MAX_CONTENT_LENGTH = 5000;

function parsePositiveId(raw) {
  if (typeof raw !== 'string' && typeof raw !== 'number') return null;
  const str = String(raw).trim();
  if (!/^\d+$/.test(str)) return null;
  const id = Number(str);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function validateContent(content) {
  if (typeof content !== 'string') {
    return { error: 'Isi catatan atau tautan wajib diisi' };
  }
  const trimmed = content.trim();
  if (!trimmed.length) {
    return { error: 'Isi catatan atau tautan wajib diisi' };
  }
  if (trimmed.length > MAX_CONTENT_LENGTH) {
    return { error: `Isi catatan maksimal ${MAX_CONTENT_LENGTH} karakter` };
  }
  return { value: trimmed };
}

async function getQuickLinks(req, res, next) {
  try {
    const items = await prisma.quickLink.findMany({
      orderBy: {
        createdAt: 'desc',
      },
    });
    return res.json(items);
  } catch (error) {
    next(error);
  }
}

async function createQuickLink(req, res, next) {
  try {
    const { content } = req.body || {};
    const validated = validateContent(content);
    if (validated.error) {
      return res.status(400).json({ error: validated.error });
    }

    const created = await prisma.quickLink.create({
      data: {
        content: validated.value,
      },
    });

    return res.status(201).json(created);
  } catch (error) {
    next(error);
  }
}

async function updateQuickLink(req, res, next) {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'ID tidak valid' });
    }

    const { content } = req.body || {};
    const validated = validateContent(content);
    if (validated.error) {
      return res.status(400).json({ error: validated.error });
    }

    const existing = await prisma.quickLink.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: 'Catatan tidak ditemukan' });
    }

    const updated = await prisma.quickLink.update({
      where: { id },
      data: {
        content: validated.value,
      },
    });

    return res.json(updated);
  } catch (error) {
    next(error);
  }
}

async function deleteQuickLink(req, res, next) {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'ID tidak valid' });
    }

    const existing = await prisma.quickLink.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: 'Catatan tidak ditemukan' });
    }

    await prisma.quickLink.delete({ where: { id } });

    return res.json({ success: true, id });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getQuickLinks,
  createQuickLink,
  updateQuickLink,
  deleteQuickLink,
};

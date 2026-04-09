const groundRepo = require("./ground.repository");

const MAX_IMAGE_STRING_CHARS = 12 * 1024 * 1024;

function isAllowedGroundImageValue(s) {
  if (s.length > MAX_IMAGE_STRING_CHARS) return false;
  if (/^data:image\/[^;]+;base64,/i.test(s)) return true;
  if (s.startsWith("/uploads/")) return true;
  if (s.startsWith("http://") || s.startsWith("https://")) return true;
  return false;
}

/** Returns one plain string (e.g. data URL) — stored in DB as-is, no JSON array wrapper. */
function assertSingleImage(images) {
  if (!Array.isArray(images) || images.length !== 1) {
    throw new Error("Exactly one ground image is required");
  }
  const url = String(images[0]).trim();
  if (!url) {
    throw new Error("Exactly one ground image is required");
  }
  if (!isAllowedGroundImageValue(url)) {
    throw new Error("Invalid ground image format or image too large");
  }
  return url;
}

exports.createGround = async (data) => {
  const imageStr = assertSingleImage(data.images);
  return await groundRepo.createGround({ ...data, images: imageStr });
};

exports.updateGround = async (data) => {
  const imageStr = assertSingleImage(data.images);
  const updated = await groundRepo.updateGround({ ...data, images: imageStr });

  if (!updated) {
    throw new Error("Ground not found or unauthorized");
  }

  return updated;
};

exports.deleteGround = async (data) => {
  const deleted = await groundRepo.deleteGround(data);

  if (!deleted) {
    throw new Error("Ground not found or unauthorized");
  }

  return deleted;
};

exports.getGrounds = async (filters) => {
  return groundRepo.getGrounds(filters);
};

exports.getMyGrounds = async (ownerId) => {
  return groundRepo.getGroundsByOwnerId(ownerId);
};

exports.getMyGroundById = async (id, ownerId) => {
  return groundRepo.getGroundByIdForOwner(id, ownerId);
};

exports.getPublicGroundById = async (id) => {
  return groundRepo.getGroundByIdPublic(id);
};
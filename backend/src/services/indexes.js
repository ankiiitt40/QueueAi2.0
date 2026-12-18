import Post from '../models/Post.js';
import Campaign from '../models/Campaign.js';

// Do not drop existing indexes or rewrite records on conflicts.
export async function validateIndexes(apply = false) {
  for (const model of [Campaign, Post]) {
    const existing = await model.collection.indexes().catch(err => {
      if (err.code === 26) return [];
      throw err;
    });
    for (const [keys, options] of model.schema.indexes()) {
      if (!options.unique) continue;
      const match = existing.find(index => JSON.stringify(index.key) === JSON.stringify(keys));
      if (match) {
        if (!match.unique || JSON.stringify(match.partialFilterExpression) !== JSON.stringify(options.partialFilterExpression))
          throw Error('Conflicting index on ' + model.modelName + ': ' + Object.keys(keys));
        continue;
      }
      const duplicate = await model.aggregate([
        { $match: options.partialFilterExpression || {} },
        ...(keys.reservedSlots ? [{ $unwind: '$reservedSlots' }] : []),
        { $group: { _id: Object.fromEntries(Object.keys(keys).map(key => [key, '$' + key])), count: { $sum: 1 } } },
        { $match: { count: { $gt: 1 } } }, { $limit: 1 }
      ]);
      if (duplicate.length) throw Error('Duplicate keys on ' + model.modelName + ': ' + Object.keys(keys));
    }
  }
  if (apply) for (const model of [Campaign, Post]) await model.createIndexes();
}

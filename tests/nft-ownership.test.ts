import { afterEach, describe, expect, spyOn, test } from 'bun:test';
import { isNFTOwner } from '../src/core/services/balance.js';
import { getPublicClient } from '../src/core/services/clients.js';

const collection = '0x1111111111111111111111111111111111111111';
const owner = '0xabcdefabcdefabcdefabcdefabcdefabcdefabcd';
const other = '0x2222222222222222222222222222222222222222';
const network = 'ethereum';
const tokenId = 42n;

describe('isNFTOwner', () => {
  const client = getPublicClient(network);
  let read: ReturnType<typeof mockRead> | undefined;

  function mockRead() {
    return spyOn(client, 'readContract');
  }

  afterEach(() => {
    read?.mockRestore();
    read = undefined;
  });

  test('returns true for the matching owner regardless of case', async () => {
    read = mockRead().mockResolvedValue('0x' + owner.slice(2).toUpperCase());
    expect(await isNFTOwner(collection, owner, tokenId, network)).toBe(true);
    expect(read).toHaveBeenCalledTimes(1);
    expect(read).toHaveBeenCalledWith(expect.objectContaining({
      address: collection,
      functionName: 'ownerOf',
      args: [tokenId],
    }));
  });

  test('returns false only after a successful read with a different owner', async () => {
    read = mockRead().mockResolvedValue(other);
    expect(await isNFTOwner(collection, owner, tokenId, network)).toBe(false);
  });

  test('propagates an RPC timeout rather than reporting non-ownership', async () => {
    const timeout = new Error('RPC request timed out');
    read = mockRead().mockRejectedValue(timeout);
    await expect(isNFTOwner(collection, owner, tokenId, network)).rejects.toBe(timeout);
  });

  test('propagates contract reverts rather than reporting non-ownership', async () => {
    const revert = new Error('execution reverted: invalid token ID');
    read = mockRead().mockRejectedValue(revert);
    await expect(isNFTOwner(collection, owner, tokenId, network)).rejects.toBe(revert);
  });
});

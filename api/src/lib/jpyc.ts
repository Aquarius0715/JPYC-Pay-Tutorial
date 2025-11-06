export const JPYC_ADDRESS = '0x431D5dfF03120AFA4bDf332c61A6e1766eF37BDB' as const // Polygon JPYC v2
export const ERC20_ABI = [
  { type: 'function', name: 'balanceOf', stateMutability: 'view', inputs: [{ name: 'owner', type: 'address' }], outputs: [{ type: 'uint256' }] },
  { type: 'function', name: 'decimals', stateMutability: 'view', inputs: [], outputs: [{ type: 'uint8' }] },
  { type: 'function', name: 'transfer', stateMutability: 'nonpayable', inputs: [{ name: 'to', type: 'address' }, { name: 'value', type: 'uint256' }], outputs: [{ type: 'bool' }] },
] as const

export const ERC20_PERMIT_ABI = [
  { type: 'function', name: 'permit', stateMutability: 'nonpayable',
    inputs: [
      { name: 'owner', type: 'address' },
      { name: 'spender', type: 'address' },
      { name: 'value', type: 'uint256' },
      { name: 'deadline', type: 'uint256' },
      { name: 'v', type: 'uint8' },
      { name: 'r', type: 'bytes32' },
      { name: 's', type: 'bytes32' }
    ], outputs: [] },
  { type: 'function', name: 'transferFrom', stateMutability: 'nonpayable',
    inputs: [
      { name: 'from', type: 'address' },
      { name: 'to', type: 'address' },
      { name: 'value', type: 'uint256' }
    ], outputs: [{ type: 'bool' }] },
] as const

export function toEip681Invoice(to: `0x${string}`, amountWei: bigint, chainId = 137) {
  // ethereum:<contract>@<chainId>/transfer?address=<to>&uint256=<amount>
  return `ethereum:${JPYC_ADDRESS}/transfer?address=${to}&uint256=${amountWei.toString()}@${chainId}`
}

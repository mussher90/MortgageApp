import { describe, it, expect } from 'vitest';
import { calculateMultipleLoans, LoanInput } from './utilities';

describe('calculateMultipleLoans', () => {
  it('should handle loan gaps correctly - loans starting in different years', () => {
    // Loan A: $100,000 at 6% for 1 year starting Jan 1, 2024
    const loanA: LoanInput = {
      id: 'loan-a',
      amount: 100000,
      startDate: new Date(2024, 0, 1),
      rate: 6,
      termYears: 1,
      extraPaymentAmount: 0,
      lumpSumPayments: [],
      offsetAccount: null,
    };

    // Loan B: $200,000 at 6% for 2 years starting Jan 1, 2026
    const loanB: LoanInput = {
      id: 'loan-b',
      amount: 200000,
      startDate: new Date(2026, 0, 1),
      rate: 6,
      termYears: 2,
      extraPaymentAmount: 0,
      lumpSumPayments: [],
      offsetAccount: null,
    };

    const result = calculateMultipleLoans([loanA, loanB]);

    // Should have data for 2024, 2026, and 2027 (gap in 2025 is OK)
    const years = result.yearlyPayments.map(p => p.year);
    expect(years).toContain(2024);
    expect(years).toContain(2026);
    expect(years).toContain(2027);
    expect(years).not.toContain(2025); // Gap year should not be included

    // Find the 2026 payment
    const payment2026 = result.yearlyPayments.find(p => p.year === 2026);
    expect(payment2026).toBeDefined();
    if (payment2026) {
      // Check Loan B 2026 principal is about $97,015
      expect(payment2026.loanPayments?.['loan-b']?.principal).toBeCloseTo(97015, -2);
      // Check Loan B 2026 interest is about $9,370
      expect(payment2026.loanPayments?.['loan-b']?.interest).toBeCloseTo(9370, -2);
    }

    // Find the 2027 payment
    const payment2027 = result.yearlyPayments.find(p => p.year === 2027);
    expect(payment2027).toBeDefined();
    if (payment2027) {
      // Check Loan B 2027 principal is about $102,985
      expect(payment2027.loanPayments?.['loan-b']?.principal).toBeCloseTo(102985, -2);
      // Check Loan B 2027 interest is about $3,371
      expect(payment2027.loanPayments?.['loan-b']?.interest).toBeCloseTo(3371, -2);
      // Loan B should be paid off (remaining balance very small)
      expect(payment2027.remainingBalance).toBeLessThan(50);
    }
  });

  it('should handle overlapping loans correctly', () => {
    // Loan A: $100,000 at 6% for 2 years starting Jan 1, 2024
    const loanA: LoanInput = {
      id: 'loan-a',
      amount: 100000,
      startDate: new Date(2024, 0, 1),
      rate: 6,
      termYears: 2,
      extraPaymentAmount: 0,
      lumpSumPayments: [],
      offsetAccount: null,
    };

    // Loan B: $50,000 at 5% for 2 years starting Jan 1, 2024 (same start)
    const loanB: LoanInput = {
      id: 'loan-b',
      amount: 50000,
      startDate: new Date(2024, 0, 1),
      rate: 5,
      termYears: 2,
      extraPaymentAmount: 0,
      lumpSumPayments: [],
      offsetAccount: null,
    };

    const result = calculateMultipleLoans([loanA, loanB]);

    // Should have data for 2024 and 2025
    const years = result.yearlyPayments.map(p => p.year);
    expect(years).toContain(2024);
    expect(years).toContain(2025);

    // Check that both loans have payments in 2024
    const payment2024 = result.yearlyPayments.find(p => p.year === 2024);
    expect(payment2024).toBeDefined();
    if (payment2024) {
      expect(payment2024.loanPayments?.['loan-a']).toBeDefined();
      expect(payment2024.loanPayments?.['loan-b']).toBeDefined();
      // Both loans should have positive principal payments
      expect(payment2024.loanPayments?.['loan-a']?.principal).toBeGreaterThan(0);
      expect(payment2024.loanPayments?.['loan-b']?.principal).toBeGreaterThan(0);
    }

    // Check that both loans have payments in 2025
    const payment2025 = result.yearlyPayments.find(p => p.year === 2025);
    expect(payment2025).toBeDefined();
    if (payment2025) {
      expect(payment2025.loanPayments?.['loan-a']).toBeDefined();
      expect(payment2025.loanPayments?.['loan-b']).toBeDefined();
      // Both loans should have positive principal payments
      expect(payment2025.loanPayments?.['loan-a']?.principal).toBeGreaterThan(0);
      expect(payment2025.loanPayments?.['loan-b']?.principal).toBeGreaterThan(0);
      // Both loans should be paid off (remaining balance very small)
      expect(payment2025.remainingBalance).toBeLessThan(50);
    }
  });

  it('should handle partially overlapping loans correctly', () => {
    // Loan A: $100,000 at 6% for 1 year starting Jan 1, 2024
    const loanA: LoanInput = {
      id: 'loan-a',
      amount: 100000,
      startDate: new Date(2024, 0, 1),
      rate: 6,
      termYears: 1,
      extraPaymentAmount: 0,
      lumpSumPayments: [],
      offsetAccount: null,
    };

    // Loan B: $80,000 at 5% for 2 years starting Jul 1, 2024 (6 months after A)
    const loanB: LoanInput = {
      id: 'loan-b',
      amount: 80000,
      startDate: new Date(2024, 6, 1),
      rate: 5,
      termYears: 2,
      extraPaymentAmount: 0,
      lumpSumPayments: [],
      offsetAccount: null,
    };

    const result = calculateMultipleLoans([loanA, loanB]);

    // Should have data for 2024, 2025, and 2026
    const years = result.yearlyPayments.map(p => p.year);
    expect(years).toContain(2024);
    expect(years).toContain(2025);
    expect(years).toContain(2026);

    // In 2024, both loans should have payments
    const payment2024 = result.yearlyPayments.find(p => p.year === 2024);
    expect(payment2024).toBeDefined();
    if (payment2024) {
      expect(payment2024.loanPayments?.['loan-a']).toBeDefined();
      expect(payment2024.loanPayments?.['loan-b']).toBeDefined();
      expect(payment2024.loanPayments?.['loan-a']?.principal).toBeGreaterThan(0);
      expect(payment2024.loanPayments?.['loan-b']?.principal).toBeGreaterThan(0);
    }

    // In 2025 and 2026, only loan B should have payments
    const payment2025 = result.yearlyPayments.find(p => p.year === 2025);
    expect(payment2025).toBeDefined();
    if (payment2025) {
      expect(payment2025.loanPayments?.['loan-b']).toBeDefined();
      expect(payment2025.loanPayments?.['loan-b']?.principal).toBeGreaterThan(0);
      // Loan A should not have payments (it's paid off)
      expect(payment2025.loanPayments?.['loan-a']).toBeUndefined();
    }

    const payment2026 = result.yearlyPayments.find(p => p.year === 2026);
    expect(payment2026).toBeDefined();
    if (payment2026) {
      expect(payment2026.loanPayments?.['loan-b']).toBeDefined();
      expect(payment2026.loanPayments?.['loan-b']?.principal).toBeGreaterThan(0);
      // Final balance should be very small
      expect(payment2026.remainingBalance).toBeLessThan(50);
    }
  });
});

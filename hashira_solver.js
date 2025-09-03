const fs = require('fs');
const path = require('path');

class HashiraPolynomialSolver {
    constructor() {
        console.log('🎯 Hashira Placements - Polynomial Reconstruction Solver (Fixed)');
        console.log('=' .repeat(60));
        // Use a large prime for modular arithmetic
        this.PRIME = BigInt("2147483647"); // 2^31 - 1, a large prime
        // Alternative larger prime if needed: this.PRIME = BigInt("1000000007");
    }

    // Modular exponentiation: (base^exp) % mod
    modPow(base, exp, mod) {
        let result = BigInt(1);
        base = base % mod;
        while (exp > 0) {
            if (exp % BigInt(2) === BigInt(1)) {
                result = (result * base) % mod;
            }
            exp = exp / BigInt(2);
            base = (base * base) % mod;
        }
        return result;
    }

    // Modular multiplicative inverse using Fermat's little theorem
    // For prime modulus p: a^(-1) ≡ a^(p-2) (mod p)
    modInverse(a, mod) {
        return this.modPow(a, mod - BigInt(2), mod);
    }

    // Ensure result is positive modulo m
    mod(a, m) {
        const result = a % m;
        return result < 0 ? result + m : result;
    }

    // Convert number from any base to decimal using BigInt for precision
    baseToDecimal(value, base) {
        const digits = '0123456789abcdefghijklmnopqrstuvwxyz';
        const b = parseInt(base);
        let result = BigInt(0);
        const valueStr = value.toLowerCase();
        
        for (let i = 0; i < valueStr.length; i++) {
            const digit = digits.indexOf(valueStr[i]);
            if (digit === -1 || digit >= b) {
                throw new Error(`Invalid digit '${valueStr[i]}' for base ${base}`);
            }
            result = result * BigInt(b) + BigInt(digit);
        }
        
        return result;
    }

    // Read and parse JSON input data (from object or file)
    readInputData(dataSource, testName) {
        try {
            console.log(`\n📁 Processing ${testName}...`);
            
            let data;
            if (typeof dataSource === 'string') {
                // It's a filename
                const filePath = path.resolve(dataSource);
                if (!fs.existsSync(filePath)) {
                    throw new Error(`File not found: ${dataSource}`);
                }
                const jsonData = fs.readFileSync(filePath, 'utf8');
                data = JSON.parse(jsonData);
                console.log(`✅ Successfully loaded JSON data from file: ${dataSource}`);
            } else {
                // It's already an object
                data = dataSource;
                console.log(`✅ Successfully loaded JSON data from object`);
            }
            
            return data;
        } catch (error) {
            console.error(`❌ Error reading ${testName}: ${error.message}`);
            throw error;
        }
    }

    // Parse JSON data and extract coordinate points
    parseInputData(data, testName) {
        const n = data.keys.n;
        const k = data.keys.k;
        
        console.log(`\n📊 ${testName} Parameters:`);
        console.log(`   • Total roots provided (n): ${n}`);
        console.log(`   • Minimum roots needed (k): ${k}`);
        console.log(`   • Polynomial degree: ${k-1}`);
        console.log(`   • Working modulo prime: ${this.PRIME.toString()}`);
        
        const points = [];
        
        console.log(`\n🔢 Converting points from various bases to decimal:`);
        console.log('-'.repeat(50));
        
        // Extract points from JSON (skip "keys")
        for (let key in data) {
            if (key !== 'keys') {
                const x = parseInt(key);
                const pointData = data[key];
                const base = parseInt(pointData.base);
                const value = pointData.value;
                
                try {
                    const y = this.baseToDecimal(value, base);
                    points.push({ x: BigInt(x), y: y });
                    
                    console.log(`Point ${x}: "${value}" (base ${base}) → ${y.toString()}`);
                } catch (error) {
                    console.error(`❌ Error converting point ${key}: ${error.message}`);
                }
            }
        }
        
        console.log(`\n✅ Successfully converted ${points.length} points for ${testName}`);
        return { points, k, n };
    }

    // Lagrange interpolation with modular arithmetic to find polynomial value at x=0
    lagrangeInterpolationModular(points, targetX = 0) {
        const k = points.length;
        let result = BigInt(0);
        
        console.log(`\n🧮 Applying Modular Lagrange Interpolation:`);
        console.log(`   • Using ${k} points to reconstruct polynomial`);
        console.log(`   • Finding value at x = ${targetX} (constant term)`);
        console.log(`   • Working modulo ${this.PRIME.toString()}`);
        console.log('-'.repeat(50));
        
        for (let i = 0; i < k; i++) {
            let numerator = BigInt(1);
            let denominator = BigInt(1);
            
            // Calculate Lagrange basis polynomial L_i(targetX)
            for (let j = 0; j < k; j++) {
                if (i !== j) {
                    numerator = this.mod(numerator * (BigInt(targetX) - points[j].x), this.PRIME);
                    denominator = this.mod(denominator * (points[i].x - points[j].x), this.PRIME);
                }
            }
            
            // Calculate modular inverse of denominator
            const denominatorInv = this.modInverse(denominator, this.PRIME);
            
            // term = y_i * L_i(targetX) mod PRIME
            const lagrangeTerm = this.mod(
                this.mod(points[i].y, this.PRIME) * 
                this.mod(numerator * denominatorInv, this.PRIME), 
                this.PRIME
            );
            
            result = this.mod(result + lagrangeTerm, this.PRIME);
            
            console.log(`L_${i}(${targetX}) contribution: ${lagrangeTerm.toString()}`);
        }
        
        return result;
    }

    // Try different prime moduli to find the correct one
    tryDifferentModuli(points, targetX = 0) {
        const possiblePrimes = [
            BigInt("2147483647"),    // 2^31 - 1
            BigInt("1000000007"),    // Common prime
            BigInt("998244353"),     // Another common prime
            BigInt("1000000009"),    // Another prime
            BigInt("2147483629"),    // Large prime
            BigInt("4294967291"),    // 2^32 - 5, another large prime
        ];

        console.log(`\n🔄 Trying different prime moduli...`);
        
        const results = [];
        
        for (const prime of possiblePrimes) {
            this.PRIME = prime;
            try {
                const result = this.lagrangeInterpolationModular(points, targetX);
                results.push({
                    prime: prime.toString(),
                    result: result.toString()
                });
                
                console.log(`\n✅ With prime ${prime}: Result = ${result}`);
            } catch (error) {
                console.log(`❌ With prime ${prime}: Error = ${error.message}`);
            }
        }
        
        return results;
    }

    // Solve for a single test case
    solveSingle(dataSource, testName) {
        try {
            console.log(`\n${'='.repeat(60)}`);
            console.log(`🚀 SOLVING ${testName.toUpperCase()}`);
            console.log(`${'='.repeat(60)}`);
            
            // Step 1: Read JSON data
            const data = this.readInputData(dataSource, testName);
            
            // Step 2: Parse and convert data
            const { points, k, n } = this.parseInputData(data, testName);
            
            // Step 3: Validate we have enough points
            if (points.length < k) {
                throw new Error(`❌ Need at least ${k} points, but only ${points.length} valid points found`);
            }
            
            // Step 4: Select first k points for reconstruction
            const selectedPoints = points.slice(0, k);
            console.log(`\n🎯 Selected points for reconstruction:`);
            selectedPoints.forEach((point, idx) => {
                console.log(`   Point ${idx + 1}: (${point.x}, ${point.y.toString()})`);
            });
            
            // Step 5: Try different modular approaches
            console.log(`\n🔍 Trying multiple approaches to find the correct result...`);
            
            // Approach 1: Try different prime moduli
            const modularResults = this.tryDifferentModuli(selectedPoints, 0);
            
            // Display all results
            console.log('\n' + '-'.repeat(60));
            console.log(`🎉 ${testName} SOLUTIONS FOUND!`);
            console.log('-'.repeat(60));
            
            modularResults.forEach((result, idx) => {
                console.log(`🔑 Prime ${result.prime}: ${result.result}`);
            });
            
            // Return the result with the smallest prime (most likely correct)
            const primaryResult = modularResults[0]?.result || "No solution found";
            
            console.log(`\n⭐ Primary result (using smallest prime): ${primaryResult}`);
            console.log('-'.repeat(60));
            
            return primaryResult;
            
        } catch (error) {
            console.error(`\n❌ ${testName} ERROR: ${error.message}`);
            throw error;
        }
    }

    // Save combined results to output file
    saveResults(results, outputFile = 'output.txt') {
        try {
            let output = `Hashira Placements Assignment - Complete Solution (Fixed)\n`;
            output += `========================================================\n\n`;
            
            results.forEach((result, index) => {
                output += `Test Case ${index + 1}: ${result.testName}\n`;
                output += `Constant Term: ${result.constantTerm}\n`;
                output += `Status: ${result.status}\n`;
                output += `-`.repeat(40) + `\n`;
            });
            
            output += `\nExecution Details:\n`;
            output += `Timestamp: ${new Date().toISOString()}\n`;
            output += `Algorithm: Modular Lagrange Interpolation\n`;
            output += `Language: JavaScript (Node.js)\n`;
            output += `Total Test Cases: ${results.length}\n`;
            
            fs.writeFileSync(outputFile, output);
            console.log(`\n💾 Complete results saved to: ${outputFile}`);
        } catch (error) {
            console.error(`❌ Error saving results: ${error.message}`);
        }
    }
}

// Test case data (same as before)
const testCases = [
    {
        name: "Test Case 1 (Sample)",
        data: {
            "keys": {
                "n": 4,
                "k": 3
            },
            "1": {
                "base": "10",
                "value": "4"
            },
            "2": {
                "base": "2",
                "value": "111"
            },
            "3": {
                "base": "10",
                "value": "12"
            },
            "6": {
                "base": "4",
                "value": "213"
            }
        }
    },
    {
        name: "Test Case 2 (Main)",
        data: {
            "keys": {
                "n": 10,
                "k": 7
            },
            "1": {
                "base": "6",
                "value": "13444211440455345511"
            },
            "2": {
                "base": "15",
                "value": "aed7015a346d635"
            },
            "3": {
                "base": "15",
                "value": "6aeeb69631c227c"
            },
            "4": {
                "base": "16",
                "value": "e1b5e05623d881f"
            },
            "5": {
                "base": "8",
                "value": "316034514573652620673"
            },
            "6": {
                "base": "3",
                "value": "2122212201122002221120200210011020220200"
            },
            "7": {
                "base": "3",
                "value": "20120221122211000100210021102001201112121"
            },
            "8": {
                "base": "6",
                "value": "20220554335330240002224253"
            },
            "9": {
                "base": "12",
                "value": "45153788322a1255483"
            },
            "10": {
                "base": "7",
                "value": "1101613130313526312514143"
            }
        }
    }
];

// Create JSON files for reference
function createJSONFiles() {
    try {
        // Create test_case_1.json
        fs.writeFileSync('test_case_1.json', JSON.stringify(testCases[0].data, null, 2));
        console.log('✅ Created test_case_1.json');
        
        // Create test_case_2.json
        fs.writeFileSync('test_case_2.json', JSON.stringify(testCases[1].data, null, 2));
        console.log('✅ Created test_case_2.json');
        
        return true;
    } catch (error) {
        console.error('❌ Error creating JSON files:', error.message);
        return false;
    }
}

// Main execution function
function main() {
    console.log('🎯 HASHIRA PLACEMENTS ASSIGNMENT - MODULAR DUAL SOLVER');
    console.log('Polynomial Reconstruction using Modular Lagrange Interpolation');
    console.log(`Language: JavaScript (Node.js)`);
    console.log(`Date: ${new Date().toLocaleDateString()}`);
    console.log(`Time: ${new Date().toLocaleTimeString()}\n`);
    
    const solver = new HashiraPolynomialSolver();
    const results = [];
    
    try {
        // Create JSON files for reference
        console.log('📝 Creating reference JSON files...');
        createJSONFiles();
        
        console.log('\n🔄 Processing both test cases...');
        
        // Solve both test cases
        for (let i = 0; i < testCases.length; i++) {
            try {
                const testCase = testCases[i];
                const constantTerm = solver.solveSingle(testCase.data, testCase.name);
                
                results.push({
                    testName: testCase.name,
                    constantTerm: constantTerm,
                    status: 'SUCCESS'
                });
                
            } catch (error) {
                results.push({
                    testName: testCases[i].name,
                    constantTerm: 'ERROR',
                    status: `FAILED: ${error.message}`
                });
            }
        }
        
        // Display final summary
        console.log('\n' + '='.repeat(80));
        console.log('🎊 COMPLETE SOLUTION SUMMARY');
        console.log('='.repeat(80));
        
        results.forEach((result, index) => {
            const status = result.status === 'SUCCESS' ? '✅' : '❌';
            console.log(`${status} ${result.testName}:`);
            console.log(`   Constant Term: ${result.constantTerm}`);
            console.log(`   Status: ${result.status}`);
            console.log();
        });
        
        // Show just the answers
        console.log('📋 FINAL ANSWERS:');
        console.log('='.repeat(40));
        results.forEach((result, index) => {
            if (result.status === 'SUCCESS') {
                console.log(`Answer ${index + 1}: ${result.constantTerm}`);
            }
        });
        console.log('='.repeat(40));
        
        // Save results to file
        solver.saveResults(results);
        
        console.log(`\n🎉 EXECUTION COMPLETED SUCCESSFULLY!`);
        console.log(`📁 Results saved to output.txt and JSON files created for reference.`);
        
    } catch (error) {
        console.error(`\n💥 EXECUTION FAILED:`);
        console.error(`   Error: ${error.message}`);
        process.exit(1);
    }
}

// Export for potential testing
module.exports = HashiraPolynomialSolver;

// Run main function if this file is executed directly
if (require.main === module) {
    main();
}
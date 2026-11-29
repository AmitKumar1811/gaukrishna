
import Link from 'next/link'
import { Footer } from '@/components/footer'

export default function RefundPolicyPage() {
    return (
        <div className="min-h-screen flex flex-col bg-background">
            <main className="flex-1">
                <div className="mx-auto max-w-4xl px-4 py-16">
                    <h1 className="text-4xl font-bold font-serif text-[#1a5f48] mb-3 text-center">Return &amp; Refund Policy</h1>
                    <p className="text-sm text-gray-500 text-center mb-10">
                        At Gau Krishna, every Panchgavya and Ayurvedic formulation is crafted and sealed with strict purity standards. Please review our policy below for a smooth and transparent resolution.
                    </p>

                    <div className="prose max-w-none text-gray-700 leading-relaxed space-y-6">
                        <section>
                            <h2 className="text-2xl font-bold text-gray-900 mt-6 mb-3">1. Eligibility for Returns</h2>
                            <p>
                                You may request a return or replacement within <strong>7 calendar days</strong> from the date of delivery. To protect product authenticity, hygiene, and safety, returns and refunds are permitted <strong>only if the product remains unopened, unused, and in its original sealed packaging</strong> with all labels and protective seals completely intact.
                            </p>
                            <p className="mt-2">
                                Opened, unsealed, or partially used bottles, jars, pouches, or consumables are <strong>not eligible</strong> for return or refund under any circumstances, unless an incorrect or transit-damaged product was delivered and verified through a valid unboxing video.
                            </p>
                        </section>

                        <section className="rounded-xl border border-[#1a5f48]/20 bg-[#1a5f48]/5 p-5">
                            <h2 className="text-2xl font-bold text-[#1a5f48] mb-3">2. Mandatory Parcel Opening (Unboxing) Video</h2>
                            <p>
                                To process any claim regarding a <strong>damaged, leaking, defective, missing, or incorrect product</strong>—or to verify package condition for a return—a <strong>complete, continuous unboxing video</strong> is strictly required. Without a valid parcel opening video, return or refund requests cannot be approved.
                            </p>
                            <ul className="list-disc pl-6 space-y-1.5 mt-3">
                                <li><strong>Record before opening:</strong> Start recording before cutting or tearing the outer courier parcel seal.</li>
                                <li><strong>One continuous take:</strong> The video must be unedited, uncut, and without pauses from start to finish.</li>
                                <li><strong>Show shipping details clearly:</strong> Clearly capture the shipping label, order/waybill number, and all sealed sides of the outer box (360-degree view) before unsealing.</li>
                                <li><strong>Inspect on camera:</strong> Keep the entire parcel and inner items inside the camera frame while opening and clearly show any damage, leakage, or discrepancy.</li>
                                <li><strong>Report within 48 hours:</strong> Share the unboxing video along with your Order ID within <strong>48 hours of delivery</strong> for damaged, missing, or wrong-item claims.</li>
                            </ul>
                        </section>

                        <section>
                            <h2 className="text-2xl font-bold text-gray-900 mt-6 mb-3">3. Non-Returnable Items</h2>
                            <ul className="list-disc pl-6 space-y-1.5">
                                <li>Any product whose tamper-evident seal, cap, foil, or outer packaging has been opened or altered.</li>
                                <li>Items returned without original packaging, invoices, or promotional freebies included with the order.</li>
                                <li>Requests raised after 7 calendar days of delivery (or after 48 hours without an unboxing video for transit damage/missing items).</li>
                            </ul>
                        </section>

                        <section>
                            <h2 className="text-2xl font-bold text-gray-900 mt-6 mb-3">4. Refund Process &amp; Timelines</h2>
                            <p>
                                Once your returned parcel reaches our facility, our quality team will inspect it to confirm that the product seal and packaging are unopened and untampered. We will notify you promptly of approval or rejection.
                            </p>
                            <ul className="list-disc pl-6 space-y-1.5 mt-2">
                                <li><strong>Prepaid Orders:</strong> Approved refunds are initiated back to your original payment method (UPI, Card, Netbanking, or Wallet) and typically reflect within <strong>5–7 business days</strong>, subject to your bank or card issuer&apos;s processing timelines.</li>
                                <li><strong>Cash on Delivery (COD) Orders:</strong> Approved refunds are transferred via UPI or NEFT/IMPS bank transfer after collecting your verified account details. Any COD handling fee charged at checkout is non-refundable once delivered.</li>
                            </ul>
                        </section>

                        <section>
                            <h2 className="text-2xl font-bold text-gray-900 mt-6 mb-3">5. Return Shipping Costs</h2>
                            <p>
                                Original shipping charges are non-refundable. If you initiate a return of an unopened product for personal reasons (such as ordering by mistake), return courier charges will be borne by the customer or deducted from the final refund amount. For verified damaged, leaking, or wrong-item deliveries supported by an uncut unboxing video, Gau Krishna will arrange a free replacement or full refund at no extra cost.
                            </p>
                        </section>

                        <section>
                            <h2 className="text-2xl font-bold text-gray-900 mt-6 mb-3">6. How to Request a Return or Contact Us</h2>
                            <p>
                                To initiate a return or submit your parcel opening video, please reach out to our support team via our{' '}
                                <Link href="/contact" className="text-[#1a5f48] font-medium underline underline-offset-4 hover:opacity-80">
                                    Contact Us
                                </Link>{' '}
                                page with your <strong>Order ID</strong>, reason for return, and the unboxing video. You can also check your delivery status anytime on our{' '}
                                <Link href="/track-order" className="text-[#1a5f48] font-medium underline underline-offset-4 hover:opacity-80">
                                    Track Order
                                </Link>{' '}
                                page.
                            </p>
                        </section>
                    </div>
                </div>
            </main>
            <Footer />
        </div>
    )
}

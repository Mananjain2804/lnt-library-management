package com.lnt.library.service;

import com.lnt.library.model.Loan;
import com.lnt.library.model.Member;
import com.lnt.library.repository.LoanRepository;
import com.lnt.library.repository.MemberRepository;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class MemberService {

    private final MemberRepository members;
    private final LoanRepository loans;

    public MemberService(MemberRepository members, LoanRepository loans) {
        this.members = members;
        this.loans = loans;
    }

    public List<Member> search(String q) {
        return members.search(Fail.blankToNull(q));
    }

    public Member get(Long id) {
        return members.findById(id).orElseThrow(() -> Fail.notFound("Member", id));
    }

    public Member create(Member member) {
        member.setMemberId(null);
        return members.save(member); // duplicate membership number / email -> 409
    }

    public Member update(Long id, Member member) {
        get(id);
        member.setMemberId(id);
        return members.save(member);
    }

    /** Rule: members are never hard-deleted (keeps loan history); DELETE sets INACTIVE. */
    public Member deactivate(Long id) {
        Member member = get(id);
        if (loans.existsByMemberMemberIdAndLoanStatus(id, Loan.Status.ACTIVE)) {
            throw Fail.conflict("Member has active loans; return them before deactivating");
        }
        member.setMemberStatus(Member.Status.INACTIVE);
        return members.save(member);
    }
}

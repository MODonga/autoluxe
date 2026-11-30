<?php
namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Inquiry;
use Illuminate\Http\Request;

class AdminInquiryController extends Controller
{
    public function index()
    {
        return Inquiry::with('car:id,slug,model,year')->latest()->paginate(25);
    }

    public function update(Request $request, Inquiry $inquiry)
    {
        $inquiry->status = $request->validate(['status' => ['required', 'in:new,answered,closed']])['status'];
        $inquiry->save();

        return $inquiry;
    }
}
